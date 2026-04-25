import { useEffect, useState } from "react";
import { Check, Sparkles, ArrowLeft, Crown, Info, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface LobbyPricingProps {
  onBack: () => void;
  userEmail: string;
}

interface ActiveLicense {
  status: string;
  startDate: string;
  endDate: string;
  licenseTypeId: {
    name: string;
    price: {
      amount: number;
      currency: string;
      billingPeriod: string;
    };
    features: string[];
  };
  maxLimits: {
    users: number;
    storageGB: number;
    apiCalls: number;
  };
  paymentStatus: string;
}

interface License {
  _id: string;
  status: string;
  maxLimits: {
    users: number;
    storageGB: number;
    apiCalls: number;
  };
  licenseTypeId: {
    name: string;
    price: {
      amount: number;
      currency: string;
      billingPeriod: string;
    };
    features: string[];
  };
}

export function LobbyPricing({ onBack, userEmail }: LobbyPricingProps) {
  const [licenses, setLicenses] = useState<License[]>([]);
  const [activeLicense, setActiveLicense] = useState<ActiveLicense | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<{
    id: string;
    name: string;
    price: number;
  } | null>(null);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [renewType, setRenewType] = useState<"manual" | "auto">("auto");
  const navigate = useNavigate();

  const PRODUCT_ID = "69589df2e70228ef3c25f26a";
  const PLAN_ORDER: Record<string, number> = {
    starter: 1,
    professional: 2,
    pro: 2,
    business: 3,
    enterprise: 4,
  };

  // Fetch active license and all plans
  useEffect(() => {
    if (!userEmail) {
      setLoading(false);
      return;
    }

    Promise.all([
      fetch(
        `https://license-system-v6ht.onrender.com/api/external/actve-license/${userEmail}?productId=${PRODUCT_ID}`
      ).then((res) => res.json()),
      fetch(
        `https://license-system-v6ht.onrender.com/api/license/licenses-by-product/${PRODUCT_ID}`
      ).then((res) => res.json()),
    ])
      .then(([licenseRes, plansRes]) => {
        console.log("Active license response:", licenseRes);
        console.log("All plans response:", plansRes);

        if (licenseRes?.success && licenseRes.activeLicense) {
          setActiveLicense(licenseRes.activeLicense);
        } else {
          setActiveLicense(null);
        }

        if (plansRes?.success && Array.isArray(plansRes.licenses)) {
          setLicenses(plansRes.licenses || []);
        } else {
          setLicenses([]);
        }
      })
      .catch((error) => {
        console.error("Error fetching pricing data:", error);
        setActiveLicense(null);
        setLicenses([]);
      })
      .finally(() => setLoading(false));
  }, [userEmail]);

  // Helper functions
  const formatBillingPeriod = (period?: string): string => {
    if (!period) return "Monthly";
    return period.charAt(0).toUpperCase() + period.slice(1);
  };

  const isCurrentPlan = (planName: string): boolean => {
    if (!activeLicense || !activeLicense.licenseTypeId) return false;
    return planName.toLowerCase() === activeLicense.licenseTypeId.name.toLowerCase();
  };

  const getCurrentPlanPriceDisplay = (): string => {
    if (!activeLicense || !activeLicense.licenseTypeId?.price) return "₹0/month";
    const price = activeLicense.licenseTypeId.price.amount;
    const period = activeLicense.licenseTypeId.price.billingPeriod;
    return `₹${price}/${period}`;
  };

  // Process plans data
  const plans = [...licenses]
    .sort((a, b) => {
      const aOrder = PLAN_ORDER[a.licenseTypeId?.name?.toLowerCase()] ?? 99;
      const bOrder = PLAN_ORDER[b.licenseTypeId?.name?.toLowerCase()] ?? 99;
      return aOrder - bOrder;
    })
    .map((license) => {
      const price = license.licenseTypeId?.price?.amount || 0;
      const planName = license.licenseTypeId?.name || "Unknown Plan";
      const isCurrent = isCurrentPlan(planName);

      return {
        id: license._id,
        name: planName,
        monthlyPrice: price,
        priceText: price === 0 ? "Free" : `₹${price}`,
        period: license.licenseTypeId?.price?.billingPeriod || "month",
        billingCycle: license.licenseTypeId?.price?.billingPeriod || "month",
        description: `Up to ${license.maxLimits.users} users`,
        highlighted: planName.toLowerCase() === "professional",
        isCurrent: isCurrent,
        cta: price === 0 ? "Get Started" : (isCurrent ? "Manage" : "Buy Now"),
        maxLimits: license.maxLimits,
        features: [
          ...(license.licenseTypeId?.features || []),
          `${license.maxLimits.users} users`,
          `${license.maxLimits.storageGB}GB storage`,
          `${license.maxLimits.apiCalls} API calls`,
        ],
      };
    });

  const handlePlanSelect = (plan: any) => {
    const isEnterprise = plan.name.toLowerCase().includes("enterprise");
    const isFree = plan.monthlyPrice === 0;
    const isCurrent = plan.isCurrent;

    // Handle current plan
    if (isCurrent) {
      setSelectedPlan({
        id: plan.id,
        name: plan.name,
        price: plan.monthlyPrice,
      });
      setShowRenewModal(true);
      return;
    }

    // Handle enterprise plan
    if (isEnterprise) {
      alert('Please contact our sales team for enterprise pricing');
      return;
    }

    // Handle free plan
    if (isFree) {
      navigate("/checkout", {
        state: {
          licenseTypeId: plan.id,
          planName: plan.name,
          monthlyPrice: plan.monthlyPrice,
          userEmail: userEmail,
        },
      });
      return;
    }

    // Handle other paid plans
    navigate("/checkout", {
      state: {
        licenseTypeId: plan.id,
        planName: plan.name,
        monthlyPrice: plan.monthlyPrice,
        userEmail: userEmail,
      },
    });
  };

  const handleProceedRenew = () => {
    if (!selectedPlan) return;

    navigate("/checkout", {
      state: {
        licenseTypeId: selectedPlan.id,
        planName: selectedPlan.name,
        monthlyPrice: selectedPlan.price,
        isRenew: true,
        autoRenew: renewType === "auto",
        userEmail: userEmail,
      },
    });

    setShowRenewModal(false);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-neutral-200">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-lg text-gray-600">Loading plans...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header with back button */}
      <div className="bg-white border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
      {/* Pricing Section */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-700 px-4 py-2 rounded-full mb-4">
              <Crown className="w-4 h-4" />
              <span>Upgrade to Pro</span>
            </div>
            <h2 className="mb-4 text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Choose Your Plan
            </h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">
              Select the perfect plan for your transcription needs
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Logged in as: <span className="font-medium">{userEmail}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {plans.map((plan) => {
              const isFree = plan.monthlyPrice === 0;
              const isEnterprise = plan.name.toLowerCase().includes("enterprise");
              const isCurrent = plan.isCurrent;

              return (
                <div
                  key={plan.id}
                  className={`relative p-8 rounded-3xl border-2 transition-all duration-300 ${
                    isCurrent
                      ? "border-purple-600 bg-purple-50/50 shadow-2xl scale-105 z-10"
                      : plan.highlighted
                      ? "border-blue-500 bg-gradient-to-br from-blue-50 to-purple-50 shadow-xl"
                      : "border-gray-200 bg-white hover:border-blue-300 hover:shadow-xl"
                  }`}
                >
                  {/* Current Plan Badge */}
                  {isCurrent && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-custom-purple text-white rounded-full text-sm font-semibold whitespace-nowrap flex items-center gap-1 shadow-lg z-50">
                      <Check className="h-4 w-4" />
                      <span>Active Plan</span>
                    </div>
                  )}

                  {/* Popular Badge */}
                  {plan.highlighted && !isCurrent && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full flex items-center gap-2">
                      <Sparkles className="h-4 w-4" />
                      <span className="text-sm font-medium">Most Popular</span>
                    </div>
                  )}

                  {/* Plan Header */}
                  <div className="mb-8">
                    <h3 className={`mb-2 text-2xl font-bold ${
                      isCurrent ? "text-purple-700" : "text-gray-900"
                    }`}>
                      {plan.name}
                    </h3>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-5xl font-bold text-gray-900">
                        {plan.priceText}
                      </span>
                      <span className="text-gray-500 text-lg">
                        /{plan.period}
                      </span>
                    </div>
                    <p className="text-gray-600 text-base">
                      {plan.description}
                    </p>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => handlePlanSelect(plan)}
                    className={`w-full py-3.5 rounded-xl font-semibold transition-all duration-300 relative overflow-hidden group ${
                      isCurrent
                        ? "bg-white border-2 border-purple-600 text-purple-600 hover:bg-purple-50"
                        : isEnterprise
                        ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        : isFree
                        ? "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        : "bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl"
                    }`}
                  >
                    <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:translate-x-full transition-transform duration-1000"></div>
                    {isCurrent
                      ? "Manage Plan"
                      : isEnterprise
                      ? "Contact Sales"
                      : isFree
                      ? "Get Started Free"
                      : "Buy Now"}
                  </button>

                  {/* Features */}
                  <div className="space-y-4 mt-8 pt-6 border-t border-gray-200">
                    {plan.features.map((feature, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className={`flex-shrink-0 h-6 w-6 rounded-full flex items-center justify-center ${
                          isCurrent ? "bg-purple-100" : "bg-gray-100"
                        }`}>
                          <Check className={`h-3.5 w-3.5 ${
                            isCurrent ? "text-purple-600" : "text-gray-600"
                          }`} />
                        </div>
                        <span className="text-gray-700 text-base">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Checkout Information */}
          <div className="mt-16 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl border border-blue-100">
            <div className="text-center">
              <h3 className="text-xl font-bold text-gray-900 mb-3">
                Secure Checkout Process
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                <div className="p-4 bg-white rounded-xl shadow-sm flex flex-col items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                    <span className="text-blue-600 font-bold">1</span>
                  </div>
                  <h4 className="font-semibold text-blue-600 mb-2">Select Plan</h4>
                  <p className="text-sm text-gray-600 text-center">
                    Choose your preferred plan
                  </p>
                </div>
                <div className="p-4 bg-white rounded-xl shadow-sm flex flex-col items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                    <span className="text-blue-600 font-bold">2</span>
                  </div>
                  <h4 className="font-semibold text-blue-600 mb-2">Checkout</h4>
                  <p className="text-sm text-gray-600 text-center">
                    Review order and payment
                  </p>
                </div>
                <div className="p-4 bg-white rounded-xl shadow-sm flex flex-col items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                    <span className="text-blue-600 font-bold">3</span>
                  </div>
                  <h4 className="font-semibold text-blue-600 mb-2">Instant Access</h4>
                  <p className="text-sm text-gray-600 text-center">
                    Plan activated immediately
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* No Active Subscription Message */}
          {!activeLicense && plans.length > 0 && (
            <div className="mt-12 text-center">
              <div className="inline-flex items-center gap-2 bg-yellow-50 border border-yellow-200 rounded-xl px-6 py-4">
                <Info className="w-5 h-5 text-yellow-600" />
                <div className="text-left">
                  <p className="text-yellow-800 font-medium">No Active Subscription</p>
                  <p className="text-yellow-700 text-sm">Get started with any plan above</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Renew/Upgrade Modal */}
      {showRenewModal && selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="fixed inset-0" onClick={() => setShowRenewModal(false)} />
          
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl z-50 overflow-hidden">
            <div className="px-8 py-6 bg-blue-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold">Manage Plan</h3>
                  <p className="text-blue-100 mt-1 font-medium">
                    {selectedPlan.name} • ₹{selectedPlan.price}/{selectedPlan.name.toLowerCase().includes("enterprise") ? "custom" : "month"}
                  </p>
                </div>
                <button
                  onClick={() => setShowRenewModal(false)}
                  className="text-white/80 hover:text-white text-2xl transition-transform hover:scale-110"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="px-8 py-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">
                  Renewal Type
                </label>
                <div className="relative bg-gray-100 rounded-2xl p-1.5 flex">
                  <div
                    className={`absolute top-1.5 left-1.5 h-[46px] w-[calc(50%-6px)] rounded-xl bg-blue-600 transition-all duration-300 ease-in-out shadow-md ${
                      renewType === "auto" ? "translate-x-full" : ""
                    }`}
                  />
                  <button
                    className={`relative z-10 flex-1 h-12 font-bold rounded-xl transition-colors duration-200 ${
                      renewType === "manual" ? "text-white" : "text-gray-500 hover:text-gray-700"
                    }`}
                    onClick={() => setRenewType("manual")}
                  >
                    Manual Renew
                  </button>
                  <button
                    className={`relative z-10 flex-1 h-12 font-bold rounded-xl transition-colors duration-200 ${
                      renewType === "auto" ? "text-white" : "text-gray-500 hover:text-gray-700"
                    }`}
                    onClick={() => setRenewType("auto")}
                  >
                    Auto Renew
                  </button>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 flex gap-4 items-start">
                <Info className="text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-blue-800 leading-relaxed font-medium">
                  {renewType === "manual"
                    ? "Payment is for this period only. You'll need to manually pay again to keep your features active after expiry."
                    : "Your subscription will auto-renew at the end of each billing period. Cancel anytime from your billing settings."}
                </p>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6">
                <h4 className="font-bold text-gray-400 text-xs uppercase tracking-widest mb-3">
                  Order Summary
                </h4>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-lg font-bold text-gray-900">{selectedPlan.name}</p>
                    <p className="text-sm text-gray-500 font-medium">
                      {renewType === "auto" ? "Auto-renew subscription" : "One-time payment"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-gray-900">₹{selectedPlan.price}</p>
                    <p className="text-xs text-gray-400">+ 18% GST</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-8 py-6 border-t border-gray-100 flex justify-between items-center bg-gray-50/50">
              <button
                onClick={() => setShowRenewModal(false)}
                className="px-6 py-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl font-bold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleProceedRenew}
                className="px-10 py-4 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-bold shadow-lg shadow-blue-200 transition-all active:scale-95"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}