
import { useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
const API_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

type Plan = {
  price: number;
  downloadLimit: number;
  durationDays: number;
};

declare global {
  interface Window {
    Razorpay: any;
  }
}

const Plans = () => {
  const [plans, setPlans] = useState<Record<string, Plan>>({});
  const [currentPlan, setCurrentPlan] = useState("");
  const [loadingPlan, setLoadingPlan] = useState("");
  const [loadingSubscription, setLoadingSubscription] = useState(true);

  // Load the logged-in user's current subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentPlan("");
        setLoadingSubscription(false);
        return;
      }

      try {
        const token = await user.getIdToken();

        const response = await fetch(
          `${API_BASE}/payment/my-subscription`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        console.log("BACKEND USER CHECK:", data);

        if (!response.ok) {
          throw new Error(data.message || "Could not load subscription");
        }

        if (data.subscriptionPlan) {
          setCurrentPlan(data.subscriptionPlan);
        }
      } catch (error) {
        console.error("Subscription loading failed:", error);
      } finally {
        setLoadingSubscription(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Load available plans
  useEffect(() => {
    fetch(`${API_BASE}/subscription/plans`)
      .then((res) => {
        if (!res.ok) throw new Error("Could not load plans");
        return res.json();
      })
      .then((data) => setPlans(data))
      .catch((error) => console.error("Error loading plans:", error));
  }, []);

  const planOrder = ["Free", "Bronze", "Silver", "Gold"];

  const descriptions: Record<string, string> = {
    Free: "A simple way to get started.",
    Bronze: "More downloads, more freedom.",
    Silver: "Perfect for everyday viewers.",
    Gold: "The ultimate download experience.",
  };

  const loadRazorpay = () => {
    return new Promise<boolean>((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);

      document.body.appendChild(script);
    });
  };

  const handlePlanSelection = async (name: string) => {
    if (name === currentPlan) return;

    if (name === "Free") {
      alert("Free plan selected!");
      return;
    }

    try {
      setLoadingPlan(name);

      const firebaseUser = auth.currentUser;

      if (!firebaseUser) {
        alert("Please sign in before purchasing a subscription.");
        setLoadingPlan("");
        return;
      }

      const idToken = await firebaseUser.getIdToken();

      const loaded = await loadRazorpay();

      if (!loaded) {
        alert("Unable to load Razorpay. Please try again.");
        setLoadingPlan("");
        return;
      }

      const response = await fetch(
        `${API_BASE}/payment/create-order`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ planName: name }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create payment order");
      }

      const options = {
        key: data.key,
        amount: data.order.amount,
        currency: data.order.currency,
        name: "YourTube",
        description: `${name} Subscription`,
        order_id: data.order.id,

        handler: async function (paymentResponse: any) {
          try {
            const currentUser = auth.currentUser;

            if (!currentUser) {
              throw new Error("Please log in again to verify your payment.");
            }

            const freshToken = await currentUser.getIdToken();

            const verifyResponse = await fetch(
              `${API_BASE}/payment/verify`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${freshToken}`,
                },
                body: JSON.stringify({
                  razorpay_order_id: paymentResponse.razorpay_order_id,
                  razorpay_payment_id: paymentResponse.razorpay_payment_id,
                  razorpay_signature: paymentResponse.razorpay_signature,
                  planName: name,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            console.log("PAYMENT VERIFICATION RESPONSE:", verifyData);

            if (!verifyResponse.ok) {
              throw new Error(
                verifyData.message || "Payment verification failed"
              );
            }

            console.log("ACTIVATED USER:", verifyData.user);

            setCurrentPlan(name);

            alert(
              `Payment verified successfully! Your ${name} plan is now activated.`
            );
          } catch (error: any) {
            console.error("Payment verification error:", error);
            alert(
              error.message ||
                "Payment received, but verification failed. Please contact support."
            );
          } finally {
            setLoadingPlan("");
          }
        },

        theme: {
          color: "#FF0033",
        },

        modal: {
          ondismiss: function () {
            setLoadingPlan("");
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response: any) {
        console.error("Payment failed:", response.error);
        alert("Payment failed. Please try again.");
        setLoadingPlan("");
      });

      razorpay.open();
    } catch (error: any) {
      console.error("Payment error:", error);
      alert(error.message || "Something went wrong.");
      setLoadingPlan("");
    }
  };

  return (
    <main className="min-h-screen bg-[#f7f7f8] text-[#171717] px-5 py-12 md:py-16">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-[#FF0033] font-bold tracking-widest uppercase text-sm mb-4">
            YOURTUBE MEMBERSHIP
          </p>

          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            Subscription
          </h1>

          <p className="text-gray-500 mt-4 text-base md:text-lg">
            Choose the perfect plan for your viewing experience.
          </p>

          {loadingSubscription ? (
            <p className="text-gray-500 mt-4 text-sm">
              Checking your current plan...
            </p>
          ) : currentPlan ? (
            <p className="text-green-700 font-bold mt-4">
              Your current plan: {currentPlan}
            </p>
          ) : (
            <p className="text-gray-500 mt-4 text-sm">
              Please sign in to view your current plan.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto items-center">
          {planOrder.map((name) => {
            const plan = plans[name];

            if (!plan) return null;

            const isCurrent = currentPlan === name;
            const featured = isCurrent || (!currentPlan && name === "Silver");

            return (
              <div
                key={name}
                className={`relative rounded-2xl p-7 transition-all duration-300 hover:-translate-y-2 ${
                  featured
                    ? "bg-[#FF0033] text-white shadow-2xl shadow-red-200 lg:scale-105 z-10"
                    : "bg-white text-[#171717] border border-gray-200 shadow-sm hover:shadow-xl"
                }`}
              >
                {featured && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-white text-[#FF0033] text-xs font-bold px-5 py-2 rounded-full shadow-md whitespace-nowrap">
                    {isCurrent ? "YOUR CURRENT PLAN" : "MOST POPULAR"}
                  </div>
                )}

                <h2 className="text-2xl font-extrabold mb-2">{name}</h2>

                <p
                  className={`text-sm min-h-10 ${
                    featured ? "text-red-100" : "text-gray-500"
                  }`}
                >
                  {descriptions[name]}
                </p>

                <div className="mt-7 mb-6">
                  <span className="text-4xl font-extrabold">
                    ₹{plan.price}
                  </span>

                  <span
                    className={`text-sm ml-1 ${
                      featured ? "text-red-100" : "text-gray-500"
                    }`}
                  >
                    / 30 days
                  </span>
                </div>

                <div
                  className={`border-t pt-6 space-y-5 text-sm ${
                    featured ? "border-red-300" : "border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-lg">✓</span>
                    <span>{plan.downloadLimit} video downloads</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-bold text-lg">✓</span>
                    <span>{plan.durationDays} days validity</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-bold text-lg">✓</span>
                    <span>Access to video library</span>
                  </div>
                </div>

                <button
                  onClick={() => handlePlanSelection(name)}
                  disabled={
                    loadingPlan !== "" ||
                    loadingSubscription ||
                    isCurrent
                  }
                  className={`w-full mt-9 py-3 rounded-full font-bold text-sm transition-all duration-200 disabled:opacity-60 ${
                    featured
                      ? "bg-white text-[#FF0033] hover:bg-gray-100"
                      : "bg-[#FF0033] text-white hover:bg-[#d9002b]"
                  }`}
                >
                  {loadingPlan === name
                    ? "Please wait..."
                    : isCurrent
                    ? "Current Plan ✓"
                    : name === "Free"
                    ? "Choose Free"
                    : "Pay ₹" + plan.price}
                </button>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-16">
          <p className="text-gray-500 text-sm">
            All paid subscriptions are valid for 30 days.
          </p>

          <p className="text-gray-400 text-xs mt-2">
            Secure payments powered by Razorpay Test Mode.
          </p>
        </div>
      </div>
    </main>
  );
};

export default Plans;
