import axios from "axios";
import { auth } from "./firebase";

const axiosInstance = axios.create({
  baseURL:
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000",
});

axiosInstance.interceptors.request.use(
  async (config) => {
    const firebaseUser = auth.currentUser;

    if (firebaseUser) {
      const token = await firebaseUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (typeof window !== "undefined") {
      const sessionToken = sessionStorage.getItem(
        "yourTubeSessionToken"
      );

      if (sessionToken) {
        config.headers["X-YourTube-Session"] = sessionToken;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const code = error.response?.data?.code;

    if (
      typeof window !== "undefined" &&
      (
        code === "IP_CHANGED_REAUTH" ||
        code === "DEVICE_NOT_TRUSTED" ||
        code === "SESSION_REAUTH_REQUIRED"
      )
    ) {
      window.dispatchEvent(new Event("yourtube:reauth"));
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
