import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";

import {
  useState,
  createContext,
  useEffect,
  useContext,
  useRef,
  type ReactNode,
  type FormEvent,
} from "react";

import { provider, auth } from "./firebase";
import axiosInstance from "./axiosinstance";

interface User {
  _id: string;
  id?: string;
  email: string;
  name: string;
  image?: string;
  channelname?: string;
}

interface OtpChallenge {
  challengeId: string;
  maskedEmail: string;
}

interface UserContextType {
  user: User | null;
  login: (userdata: User) => void;
  logout: () => Promise<void>;
  handlegooglesignin: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const getDeviceId = () => {
  let deviceId = localStorage.getItem("yourTubeDeviceId");

  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem("yourTubeDeviceId", deviceId);
  }

  return deviceId;
};

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [otpChallenge, setOtpChallenge] = useState<OtpChallenge | null>(null);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const processingUid = useRef<string | null>(null);
  const reauthInProgress = useRef(false);

  const login = (userdata: User) => {
    setUser(userdata);
    localStorage.setItem("user", JSON.stringify(userdata));
  };

  const logout = async () => {
    setUser(null);
    setOtpChallenge(null);
    setOtp("");
    sessionStorage.removeItem("yourTubeSessionToken");
    localStorage.removeItem("user");
    processingUid.current = null;

    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error during sign out:", error);
    }
  };

  const handlegooglesignin = async () => {
    try {
      setOtpError("");
      await signInWithPopup(auth, provider);
      // onAuthStateChanged handles backend login and OTP.
    } catch (error) {
      console.error("Google sign-in error:", error);
      setOtpError("Google sign-in was unsuccessful. Please try again.");
    }
  };

  const startFreshLogin = async () => {
    if (reauthInProgress.current) return;

    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return;

    reauthInProgress.current = true;
    sessionStorage.removeItem("yourTubeSessionToken");
    localStorage.removeItem("user");
    setUser(null);
    setOtpChallenge(null);
    setOtp("");
    setAuthLoading(true);

    try {
      const idToken = await firebaseUser.getIdToken(true);

const response = await axiosInstance.post(
  "/user/login",
  {
    deviceId: getDeviceId(),
    name: firebaseUser.displayName,
    image: firebaseUser.photoURL || "https://github.com/shadcn.png",
  },
  {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  }
);

      if (response.data.requiresOtp) {
        setOtpChallenge({
          challengeId: response.data.challengeId,
          maskedEmail: response.data.maskedEmail,
        });
        setOtpError("Your network or device changed. Enter the new verification code.");
      } else if (response.data.sessionToken && response.data.result) {
        sessionStorage.setItem(
          "yourTubeSessionToken",
          response.data.sessionToken
        );
        login(response.data.result);
        setOtpError("");
      } else {
        throw new Error("Unexpected login response");
      }
    } catch (error: any) {
      console.error("Fresh login error:", error);
      setOtpError(
        error.response?.data?.message || "Unable to restart verification. Please sign in again."
      );
    } finally {
      reauthInProgress.current = false;
      setAuthLoading(false);
    }
  };

  const verifyOtp = async (event: FormEvent) => {
    event.preventDefault();

    if (!otpChallenge || otp.length !== 6) {
      setOtpError("Enter the six-digit verification code.");
      return;
    }

    const firebaseUser = auth.currentUser;

    if (!firebaseUser) {
      setOtpError("Your Google sign-in expired. Please sign in again.");
      return;
    }

    try {
      setOtpLoading(true);
      setOtpError("");

      const response = await axiosInstance.post("/user/verify-otp", {
        challengeId: otpChallenge.challengeId,
        otp,
        deviceId: getDeviceId(),
      });

      if (!response.data.sessionToken || !response.data.result) {
        throw new Error("Invalid verification response");
      }

      sessionStorage.setItem(
        "yourTubeSessionToken",
        response.data.sessionToken
      );

      login(response.data.result);
      setOtpChallenge(null);
      setOtp("");
    } catch (error: any) {
      if (error.response?.data?.code === "IP_CHANGED_RESTART_LOGIN") {
        setOtpError("Your network changed. Requesting a new verification code...");
        await startFreshLogin();
      } else {
        setOtpError(
          error.response?.data?.message || "Verification failed. Try again."
        );
      }
    } finally {
      setOtpLoading(false);
    }
  };

  useEffect(() => {
    const handleReauthentication = () => {
      void startFreshLogin();
    };

    window.addEventListener("yourtube:reauth", handleReauthentication);

    return () => {
      window.removeEventListener("yourtube:reauth", handleReauthentication);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setOtpChallenge(null);
        localStorage.removeItem("user");
        sessionStorage.removeItem("yourTubeSessionToken");
        processingUid.current = null;
        setAuthLoading(false);
        return;
      }

      if (processingUid.current === firebaseUser.uid) return;

      processingUid.current = firebaseUser.uid;
      setAuthLoading(true);
      setUser(null);
      setOtpChallenge(null);

      try {
       const idToken = await firebaseUser.getIdToken(true);

const response = await axiosInstance.post(
  "/user/login",
  {
    deviceId: getDeviceId(),
    name: firebaseUser.displayName,
    image: firebaseUser.photoURL || "https://github.com/shadcn.png",
  },
  {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  }
);

        if (response.data.requiresOtp) {
          sessionStorage.removeItem("yourTubeSessionToken");
          setOtpChallenge({
            challengeId: response.data.challengeId,
            maskedEmail: response.data.maskedEmail,
          });
        } else if (response.data.sessionToken && response.data.result) {
          sessionStorage.setItem(
            "yourTubeSessionToken",
            response.data.sessionToken
          );
          login(response.data.result);
        } else {
          throw new Error("Unexpected login response");
        }
      } catch (error: any) {
        console.error("Automatic login error:", error);
        setOtpError(
          error.response?.data?.message || "Unable to complete sign-in."
        );
        processingUid.current = null;
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <UserContext.Provider
      value={{ user, login, logout, handlegooglesignin }}
    >
      {children}

      {otpChallenge && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 text-black shadow-2xl">
            <h2 className="mb-2 text-2xl font-bold">
              Verify your device
            </h2>

            <p className="mb-5 text-sm text-gray-600">
              We sent a six-digit verification code to{" "}
              <strong>{otpChallenge.maskedEmail}</strong>.
              Enter it below to complete your YourTube sign-in.
            </p>

            <form onSubmit={verifyOtp}>
              <label
                htmlFor="yourTubeOtp"
                className="mb-2 block text-sm font-medium"
              >
                Verification code
              </label>

              <input
                id="yourTubeOtp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit code"
                className="mb-4 w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-xl tracking-[0.4em] outline-none focus:border-blue-500"
                required
              />

              {otpError && (
                <p className="mb-3 text-sm text-red-600">{otpError}</p>
              )}

              <button
                type="submit"
                disabled={otpLoading || otp.length !== 6}
                className="w-full rounded-lg bg-red-600 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {otpLoading ? "Verifying..." : "Verify and sign in"}
              </button>
            </form>

            <button
              type="button"
              onClick={logout}
              className="mt-4 w-full text-sm text-gray-600 underline"
            >
              Cancel and sign out
            </button>
          </div>
        </div>
      )}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);

  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }

  return context;
};
