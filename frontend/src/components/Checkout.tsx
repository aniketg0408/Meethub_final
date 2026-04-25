import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Check, CreditCard, Shield, Lock, Users, Zap, Star,
  AlertCircle, CheckCircle, Video, Mail
} from "lucide-react";
import { purchaseLicense } from "../api/license";
import { useContext } from "react";
import { AuthContext } from "../src/context/AuthContext";
import { createOrder, verifyPayment } from "../api/payment";
import { loadRazorpay } from "../utils/loadRazorpay";
import { getStoredUser } from "../api/auth";
import { PLAN_TIERS } from "../api/upgrade-utils";

type BillingCycle = "monthly" | "quarterly" | "half-yearly" | "yearly";
type ToastType = "success" | "error";
interface Toast { id: number; message: string; type: ToastType; }

interface CheckoutPlan {
  id: string;
  licenseTypeId: string;
  name: string;
  pricePerUser: number;
  includedUsers: number;
  period: string;
  features: any[];
  recommended?: boolean;
  discountConfig: {
    monthly: number;
    quarterly: number;
    "half-yearly": number;
    yearly: number;
  };
}

interface CheckoutPageProps {
  selectedPlan: string;
  initialBillingCycle: BillingCycle;
  onBack: () => void;
}

// ── TOAST PORTAL ─────────────────────────────────────────────────────────────
function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: number) => void }) {
  return createPortal(
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="pointer-events-auto relative flex items-start gap-2.5 bg-white border border-gray-100 rounded-xl shadow-xl px-4 py-3 min-w-[260px] max-w-[320px] overflow-hidden"
          >
            {toast.type === "success"
              ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
              : <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            }
            <p className="text-sm text-gray-800 font-medium flex-1 leading-snug">{toast.message}</p>
            <button onClick={() => onRemove(toast.id)} className="text-gray-300 hover:text-gray-500 transition-colors flex-shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
            <motion.div
              initial={{ scaleX: 1 }} animate={{ scaleX: 0 }}
              transition={{ duration: 4, ease: "linear" }}
              style={{ transformOrigin: "left" }}
              className={`absolute bottom-0 left-0 right-0 h-0.5 ${toast.type === "success" ? "bg-cyan-400" : "bg-red-400"}`}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

// ── CHECKOUT PAGE ────────────────────────────────────────────────────────────
export function CheckoutPage({ selectedPlan, initialBillingCycle, onBack }: CheckoutPageProps) {
  const navigate = useNavigate();
  const { user: loggedInUser } = useContext(AuthContext);

  const [plans, setPlans] = useState<CheckoutPlan[]>([]);
  const [activePlan, setActivePlan] = useState<string>(selectedPlan);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initialBillingCycle);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "", email: "", phone: "",
    address: "", city: "", state: "", pincode: "", gstNumber: "",
  });

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAlreadyActiveModal, setShowAlreadyActiveModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  
  const [existingLicenseName, setExistingLicenseName] = useState<string>("");
  const [existingIsFreePlan, setExistingIsFreePlan] = useState<boolean>(false);
  const [planRestrictionMessage, setPlanRestrictionMessage] = useState<string>("");

  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((message: string, type: ToastType) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);
  const removeToast = useCallback((id: number) => setToasts(prev => prev.filter(t => t.id !== id)), []);

  useEffect(() => {
    if (!loggedInUser?.email) return;
    const checkExisting = async () => {
      try {
        const res = await fetch(
          `https://license-system-v6ht.onrender.com/api/external/actve-license/${loggedInUser.email}?productId=69589df2e70228ef3c25f26a`,
          { headers: { "x-api-key": "my-secret-key-123" } }
        );
        if (res.ok) {
          const data = await res.json();
          const license = data.activeLicense || data.license || data.data;
          
          if (license && (license.status === "active" || license.status === "Active")) {
            const lt = license.licenseTypeId || license.licenseType || {};
            const name = lt.name || "Current";
            const priceAmount = lt.price?.amount ?? null;
            setExistingLicenseName(name);
            setExistingIsFreePlan(Number(priceAmount) === 0);
          }
        }
      } catch (err) { console.error("License check failed:", err); }
    };
    checkExisting();
  }, [loggedInUser?.email]);

  useEffect(() => {
    const loadPlans = async () => {
      try {
        const res = await fetch(
          "https://license-system-v6ht.onrender.com/api/license/public/licenses-by-product/69589df2e70228ef3c25f26a",
          { headers: { "x-api-key": "my-secret-key-123" } }
        );
        const data = await res.json();
        const licenses = data.licenses || data.data || [];
        
        const mappedPlans = licenses.map((lic: any) => {
          const lt = lic.licenseType || lic.licenseTypeId || {};
          let userCount = 1;
          
          const rawFeatures = lt.features || [];
          if (Array.isArray(rawFeatures)) {
            for (const f of rawFeatures) {
              if (typeof f === "object") {
                const slug = (f.featureSlug || "").toLowerCase();
                if (f.featureType === "limit" && typeof (f.limitValue ?? f.value) === "number" && (slug.includes("user"))) {
                  userCount = f.limitValue ?? f.value;
                }
              }
            }
          }

          return {
            id: lic._id,
            licenseTypeId: lt._id,
            name: lt.name || "Plan",
            pricePerUser: lt.price?.amount ?? 0,
            includedUsers: userCount,
            period: lt.price?.billingPeriod ?? "monthly",
            features: rawFeatures.length ? rawFeatures : [{ displayName: "AI Meeting Transcription" }, { displayName: "Real-time summaries" }],
            recommended: (lt.name || "").toLowerCase() === "professional" || (lt.name || "").toLowerCase() === "pro",
            discountConfig: lt.discountConfig || { monthly: 0, quarterly: 5, "half-yearly": 10, yearly: 20 },
          };
        });

        setPlans(mappedPlans);
        if (!mappedPlans.find((p: any) => p.id === activePlan) && mappedPlans.length > 0) {
          setActivePlan(mappedPlans[0].id);
        }
      } catch (err) {
        showToast("Failed to load plans. Please go back and try again.", "error");
      } finally {
        setLoading(false);
      }
    };
    loadPlans();
  }, []);

  useEffect(() => {
    if (loggedInUser?.email) {
      setFormData(prev => ({
        ...prev,
        email: loggedInUser.email,
        fullName: loggedInUser.name || prev.fullName,
      }));
    }
  }, [loggedInUser?.email]);

  const handleInputChange = (field: string, value: string) => setFormData(prev => ({ ...prev, [field]: value }));

  if (loading || !plans.length) return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
      <div className="text-center">
        <div className="h-10 w-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-500 text-sm font-medium">Loading checkout...</p>
      </div>
    </div>
  );

  const currentPlan = plans.find((p) => p.id === activePlan) || plans[0];
  const pricePerUser = currentPlan.pricePerUser;
  const userCount = currentPlan.includedUsers;
  const isFreePlan = pricePerUser === 0;
  const monthlyBaseCost = pricePerUser * userCount;

  let subtotal = monthlyBaseCost;
  if (billingCycle === "quarterly") subtotal = monthlyBaseCost * 3;
  if (billingCycle === "half-yearly") subtotal = monthlyBaseCost * 6;
  if (billingCycle === "yearly") subtotal = monthlyBaseCost * 12;

  const discountPercent = currentPlan?.discountConfig?.[billingCycle] ?? 0;
  const discountAmount = subtotal * (discountPercent / 100);
  const priceAfterDiscount = subtotal - discountAmount;
  const gstAmount = !isFreePlan ? Math.round(priceAfterDiscount * 0.18 * 100) / 100 : 0;
  const finalAmountDue = !isFreePlan ? Math.round((priceAfterDiscount + gstAmount) * 100) / 100 : 0;

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedInUser?.email) { showToast("Session expired. Please login again.", "error"); return; }

    const currentExistingPlan = existingLicenseName.toLowerCase();
    const selectedPlanName = currentPlan.name.toLowerCase();
    const currentTier = PLAN_TIERS[currentExistingPlan]?.tier ?? -1;
    const selectedTier = PLAN_TIERS[selectedPlanName]?.tier ?? -1;

    if (currentExistingPlan && currentExistingPlan === selectedPlanName) {
      setPlanRestrictionMessage(`You already have the ${currentPlan.name} plan active. Please choose a higher plan to upgrade.`);
      setShowAlreadyActiveModal(true);
      return;
    }

    if (currentExistingPlan && currentTier !== -1 && selectedTier !== -1 && selectedTier < currentTier) {
      setPlanRestrictionMessage(`Your ${existingLicenseName} plan is currently active. You can upgrade to a higher plan, but downgrades are not allowed.`);
      setShowAlreadyActiveModal(true);
      return;
    }
    
    if (existingLicenseName && existingIsFreePlan && isFreePlan) {
      setPlanRestrictionMessage(`You already have the ${existingLicenseName} free plan active. Upgrade to a paid plan to unlock more features.`);
      setShowAlreadyActiveModal(true);
      return;
    }

    if (existingLicenseName && !existingIsFreePlan) {
      if (currentTier !== -1 && selectedTier !== -1 && selectedTier > currentTier) {
        // Allow paid-plan upgrades to continue into purchase flow.
      } else {
        setPlanRestrictionMessage(`Your ${existingLicenseName} plan is already active. Please choose a higher plan to continue.`);
        setShowAlreadyActiveModal(true);
        return;
      }
    }

    try {
      setActivating(true);
      const purchaseRes = await purchaseLicense({
        name: formData.fullName,
        email: loggedInUser.email,
        licenseId: currentPlan.id,
        billingCycle,
        amount: Math.round(finalAmountDue),
        currency: "INR",
        source: "Meethub",
        participantCount: currentPlan.includedUsers,
      });

      if (isFreePlan) {
        window.dispatchEvent(new Event("licenseActivated"));
        setShowSuccessModal(true);
        setTimeout(() => navigate("/"), 2500);
        return;
      }

      const data = purchaseRes.data || purchaseRes;
      if (!data?.transactionId || !data?.userId) throw new Error("Transaction data missing");

      const order = await createOrder({ 
        userId: data.userId, 
        licenseId: currentPlan.id, 
        billingCycle, 
        amount: Math.round(finalAmountDue * 100) 
      });

      if (!order?.orderId) throw new Error("Failed to create Razorpay order");
      
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Payment gateway failed to load");

      const rzp = new (window as any).Razorpay({
        key: order.key,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "Meethub",
        description: `${currentPlan.name} — ${currentPlan.includedUsers} users × ${billingCycle}`,
        prefill: { name: formData.fullName, email: loggedInUser.email, contact: formData.phone },
        theme: { color: "#0891b2" },
        handler: async (response: any) => {
          try {
            await verifyPayment({
              transactionId: data.transactionId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });

            window.dispatchEvent(new Event("licenseActivated"));
            navigate(`/payment-success?txn=${data.transactionId}&plan=${encodeURIComponent(activePlan)}&cycle=${billingCycle}`);
          } catch {
            showToast("Payment verification failed. Contact support.", "error");
          }
        },
        modal: { ondismiss: () => setActivating(false) },
      });
      rzp.open();
    } catch (error: any) {
      const msg = String(error?.response?.data?.message || error?.message || "Checkout failed. Please try again.");
      
      // ✅ FIX 2: If the backend throws "Already Subscribed", we assume the free plan was assigned during registration.
      // We seamlessly unlock the header and let the user into the app.
      if (msg.toLowerCase().includes("already") && (msg.toLowerCase().includes("subscription") || msg.toLowerCase().includes("license") || msg.toLowerCase().includes("plan") || msg.toLowerCase().includes("active"))) {
        
        window.dispatchEvent(new Event("licenseActivated"));
        
        if (isFreePlan) {
          setShowSuccessModal(true);
          setTimeout(() => navigate("/"), 2500);
        } else {
          if (!existingLicenseName) {
            setExistingLicenseName(currentPlan.name);
            setExistingIsFreePlan(false);
          }
          setPlanRestrictionMessage(`Your ${existingLicenseName || currentPlan.name} plan is already active. Please choose a higher plan to continue.`);
          setShowAlreadyActiveModal(true);
        }
      } else {
        showToast(msg, "error");
      }
      setActivating(false);
    }
  };

  const getBillingPeriodText = () => ({ monthly: "1 month", quarterly: "3 months", "half-yearly": "6 months", yearly: "12 months" }[billingCycle]);
  const getBillingText = () => ({ monthly: "Monthly", quarterly: "Quarterly", "half-yearly": "Half-Yearly", yearly: "Yearly" }[billingCycle]);

  const inputClass = "w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent focus:bg-white transition-all duration-200 text-sm";
  const labelClass = "block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5";

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        .checkout-root * { font-family: 'Inter', sans-serif; }
        .checkout-root { background: #f8fafc; background-image: radial-gradient(circle at 20% 10%, rgba(8,145,178,0.06) 0%, transparent 50%), radial-gradient(circle at 80% 90%, rgba(6,182,212,0.04) 0%, transparent 50%); min-height: 100vh; }
        .card { background: white; border-radius: 20px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.04); }
        .cycle-btn { position: relative; padding: 8px 12px; font-size: 12px; font-weight: 500; border-radius: 10px; border: 1.5px solid #e2e8f0; background: white; color: #64748b; cursor: pointer; transition: all 0.18s ease; text-align: center; }
        .cycle-btn:hover { border-color: #0891b2; color: #0891b2; }
        .cycle-btn.active { border-color: #0891b2; background: linear-gradient(135deg, #ecfeff, #f0fdff); color: #0891b2; font-weight: 600; box-shadow: 0 0 0 3px rgba(8,145,178,0.08); }
        .pay-btn { width: 100%; padding: 15px 24px; background: linear-gradient(135deg, #0891b2, #06b6d4); color: white; border: none; border-radius: 14px; font-size: 15px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s ease; letter-spacing: 0.01em; box-shadow: 0 4px 14px rgba(8,145,178,0.25); }
        .pay-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(8,145,178,0.35); background: linear-gradient(135deg, #0e7490, #0891b2); }
        .pay-btn:active { transform: translateY(0); }
        .pay-btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; box-shadow: none; }
        .plan-badge { background: linear-gradient(135deg, #ecfeff, #cffafe); border: 1px solid #a5f3fc; border-radius: 12px; padding: 16px; }
        .divider { height: 1px; background: linear-gradient(to right, transparent, #e2e8f0, transparent); margin: 16px 0; }
        .security-pill { display: flex; align-items: center; gap: 6px; padding: 8px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 100px; font-size: 12px; color: #64748b; font-weight: 500; }
        .step-number { width: 22px; height: 22px; background: linear-gradient(135deg, #0891b2, #06b6d4); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
        .amount-display { font-family: 'Inter', sans-serif; font-size: 28px; font-weight: 500; color: #0f172a; letter-spacing: -0.02em; }
        .summary-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; }
        .summary-label { font-size: 13px; color: #64748b; }
        .summary-value { font-size: 13px; color: #1e293b; font-weight: 500; }
        .discount-value { color: #059669; font-weight: 600; font-size: 13px; }
        .close-btn { padding: 8px; border: 1.5px solid #e2e8f0; border-radius: 10px; background: white; color: #94a3b8; cursor: pointer; transition: all 0.18s; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .close-btn:hover { border-color: #cbd5e1; color: #475569; background: #f8fafc; }
        .modal-overlay { position: fixed; inset: 0; z-index: 200; display: flex; align-items: center; justify-content: center; background: rgba(15,23,42,0.5); backdrop-filter: blur(8px); padding: 16px; }
        .modal-card { background: white; border-radius: 24px; padding: 44px 40px 40px; max-width: 420px; width: 100%; text-align: center; box-shadow: 0 32px 80px rgba(0,0,0,0.2); position: relative; border-top: 4px solid transparent; background-image: linear-gradient(white, white), linear-gradient(90deg, #06b6d4, #0891b2, #6366f1); background-origin: border-box; background-clip: padding-box, border-box; animation: modalIn 0.35s cubic-bezier(0.34,1.56,0.64,1); }
        @keyframes modalIn { from { opacity: 0; transform: scale(0.88) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        .modal-check-ring { width: 72px; height: 72px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; animation: popIn 0.4s cubic-bezier(0.34,1.56,0.64,1) 0.1s both; }
        @keyframes popIn { from { transform: scale(0.5); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .modal-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; padding: 5px 14px; border-radius: 100px; margin-bottom: 16px; letter-spacing: 0.03em; }
        .modal-btn { padding: 13px; border: none; border-radius: 12px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: 'Inter', sans-serif; transition: all 0.2s; }
        .checkout-main-grid { display: grid; grid-template-columns: 1fr 380px; gap: 24px; align-items: start; }
        .checkout-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; }
        .checkout-header-title { font-size: 26px; font-weight: 700; color: #0f172a; letter-spacing: -0.02em; }
        .checkout-header-sub { font-size: 14px; color: #64748b; margin-top: 3px; }
        .order-summary-card { padding: 24px; position: sticky; top: 24px; }
        @media (max-width: 768px) {
          .checkout-main-grid { grid-template-columns: 1fr !important; }
          .checkout-form-grid { grid-template-columns: 1fr !important; }
          .checkout-header-title { font-size: 20px !important; }
          .checkout-header-sub { font-size: 12px !important; }
          .order-summary-card { position: static !important; top: auto !important; padding: 16px !important; }
          .modal-card { padding: 28px 20px 24px !important; border-radius: 18px !important; }
          .amount-display { font-size: 22px !important; }
          .cycle-btn { font-size: 11px !important; padding: 7px 8px !important; }
        }
      `}</style>

      <div className="checkout-root">
        <div className="py-6 px-3 sm:py-10 sm:px-4">
          <div className="container mx-auto max-w-6xl">
            <div className="flex items-start justify-between mb-6 sm:mb-8 gap-3">
              <div style={{ minWidth: 0 }}>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Zap className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-xs font-semibold text-cyan-600 uppercase tracking-widest">MeetHub Checkout</span>
                </div>
                <h1 className="checkout-header-title">Complete Your Order</h1>
                <p className="checkout-header-sub">Just one step away from transforming your meeting experience</p>
              </div>
              <button className="close-btn" onClick={onBack} title="Back to Plans">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="checkout-main-grid">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="card" style={{ padding: '20px 24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <div className="step-number">1</div>
                    <span style={{ fontSize: 15, fontWeight: 600, color: '#1e293b' }}>Selected Plan</span>
                  </div>
                  <div className="plan-badge">
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <span style={{ fontSize: 20, fontWeight: 700, color: '#0891b2' }}>{currentPlan.name}</span>
                          {currentPlan.recommended && (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 3, padding: '3px 10px', background: 'linear-gradient(135deg,#0891b2,#06b6d4)', color: 'white', borderRadius: 100, fontSize: 11, fontWeight: 600 }}>
                              <Star className="w-3 h-3" fill="white" /> Recommended
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                          <span style={{ fontSize: 22, fontWeight: 500, color: '#0f172a' }}>&#x20B9;{currentPlan.pricePerUser}</span>
                          <span style={{ fontSize: 12, color: '#94a3b8' }}>/user/month</span>
                        </div>
                      </div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                        {currentPlan.features.slice(0, 3).map((feature: any, idx: number) => (
                          <li key={idx} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#475569', marginBottom: 4 }}>
                            <div style={{ width: 16, height: 16, background: '#dcfce7', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Check style={{ width: 10, height: 10, color: '#16a34a' }} />
                            </div>
                            {feature.uiLabel || feature.displayName || feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="card" style={{ padding: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                    <div className="step-number">2</div>
                    <div>
                      <span style={{ fontSize: 15, fontWeight: 600, color: '#1e293b' }}>Billing Information</span>
                      <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 1 }}>Enter your company and billing details</p>
                    </div>
                  </div>
                  <form onSubmit={handleProceedToPayment} id="checkout-form">
                    <div className="checkout-form-grid">
                      <div className="col-span-1 md:col-span-2">
                        <label className={labelClass}>Full Name *</label>
                        <input type="text" placeholder="John Doe" value={formData.fullName} onChange={e => handleInputChange('fullName', e.target.value)} className={inputClass} required />
                      </div>
                      <div>
                        <label className={labelClass}>Email Address *</label>
                        <input
                          type="email"
                          value={formData.email}
                          readOnly
                          className={inputClass}
                          style={{ cursor: 'not-allowed', backgroundColor: '#f1f5f9', color: '#64748b' }}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Phone Number *</label>
                        <input type="tel" placeholder="+91 98765 43210" value={formData.phone} onChange={e => handleInputChange('phone', e.target.value)} className={inputClass} required />
                      </div>
                      <div className="col-span-1 md:col-span-2">
                        <label className={labelClass}>Address *</label>
                        <input type="text" placeholder="Street address" value={formData.address} onChange={e => handleInputChange('address', e.target.value)} className={inputClass} required />
                      </div>
                      <div>
                        <label className={labelClass}>City *</label>
                        <input type="text" placeholder="Mumbai" value={formData.city} onChange={e => handleInputChange('city', e.target.value)} className={inputClass} required />
                      </div>
                      <div>
                        <label className={labelClass}>State *</label>
                        <input type="text" placeholder="Maharashtra" value={formData.state} onChange={e => handleInputChange('state', e.target.value)} className={inputClass} required />
                      </div>
                      <div>
                        <label className={labelClass}>Pincode *</label>
                        <input type="text" placeholder="400001" value={formData.pincode} onChange={e => handleInputChange('pincode', e.target.value)} className={inputClass} required />
                      </div>
                      <div>
                        <label className={labelClass}>GST Number <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(Optional)</span></label>
                        <input type="text" placeholder="22AAAAA0000A1Z5" value={formData.gstNumber} onChange={e => handleInputChange('gstNumber', e.target.value)} className={inputClass} />
                      </div>
                    </div>
                  </form>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', padding: '14px 0' }}>
                  <div className="security-pill"><Shield className="w-3.5 h-3.5" style={{ color: '#0891b2' }} /> SSL Secured</div>
                  <div className="security-pill"><Lock className="w-3.5 h-3.5" style={{ color: '#0891b2' }} /> 256-bit Encryption</div>
                  <div className="security-pill"><Check className="w-3.5 h-3.5" style={{ color: '#0891b2' }} /> PCI Compliant</div>
                </div>
              </div>

              <div className="card order-summary-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <div className="step-number">3</div>
                  <span style={{ fontSize: 15, fontWeight: 600, color: '#1e293b' }}>Order Summary</span>
                </div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
                  <span style={{ padding: '5px 12px', background: '#f0fdff', border: '1px solid #a5f3fc', color: '#0891b2', borderRadius: 8, fontSize: 12, fontWeight: 600 }}>{currentPlan.name}</span>
                  <span style={{ padding: '5px 12px', background: '#f0fdff', border: '1px solid #a5f3fc', color: '#0891b2', borderRadius: 8, fontSize: 12, fontWeight: 600 }}>{getBillingText()}</span>
                </div>

                {!isFreePlan && (
                  <>
                    <p style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Billing Cycle</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 20 }}>
                      <button type="button" className={`cycle-btn ${billingCycle === 'monthly' ? 'active' : ''}`} onClick={() => setBillingCycle("monthly")}>Monthly</button>
                      {(["quarterly", "half-yearly", "yearly"] as BillingCycle[]).map(cycle => {
                        const pct = currentPlan?.discountConfig?.[cycle] ?? 0;
                        const labels: Record<string, string> = { quarterly: "Quarterly", "half-yearly": "Half-Yearly", yearly: "Yearly" };
                        return (
                          <button key={cycle} type="button" className={`cycle-btn ${billingCycle === cycle ? 'active' : ''}`} onClick={() => setBillingCycle(cycle)}>
                            {labels[cycle]}{pct > 0 && <span style={{ marginLeft: 4, color: '#059669', fontWeight: 700 }}>&minus;{pct}%</span>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="divider" />
                  </>
                )}

                <div style={{ marginBottom: 4 }}>
                  <div className="summary-row"><span className="summary-label">Price per user/month</span><span className="summary-value">&#x20B9;{pricePerUser.toLocaleString('en-IN')}</span></div>
                  <div className="summary-row"><span className="summary-label">Number of users</span><span className="summary-value">x{userCount}</span></div>
                  <div className="summary-row"><span className="summary-label">Billing period</span><span className="summary-value">{getBillingPeriodText()}</span></div>
                </div>
                
                <div className="divider" />
                
                <div>
                  <div className="summary-row"><span className="summary-label" style={{ fontWeight: 600 }}>Subtotal</span><span className="summary-value">&#x20B9;{Math.round(subtotal).toLocaleString('en-IN')}</span></div>
                  {discountPercent > 0 && <div className="summary-row"><span style={{ fontSize: 13, color: '#059669', fontWeight: 500 }}>Discount ({discountPercent}%)</span><span className="discount-value">&minus;&#x20B9;{Math.round(discountAmount).toLocaleString('en-IN')}</span></div>}
                  {!isFreePlan && <div className="summary-row"><span className="summary-label">GST (18%)</span><span className="summary-value">&#x20B9;{gstAmount.toLocaleString('en-IN')}</span></div>}
                </div>
                
                <div style={{ background: 'linear-gradient(135deg, #f0fdff, #ecfeff)', border: '1px solid #a5f3fc', borderRadius: 14, padding: '16px', margin: '16px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>Total Amount Due</span>
                    <span className="amount-display">&#x20B9;{finalAmountDue.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button type="submit" form="checkout-form" disabled={activating} className="pay-btn">
                  <CreditCard className="w-4 h-4" />
                  {activating ? "Processing..." : isFreePlan ? "Activate Free Plan" : "Proceed to Payment"}
                </button>

                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {["Secure payment processing", "Money-back guarantee", "Cancel anytime"].map(text => (
                    <div key={text} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#94a3b8' }}>
                      <Check style={{ width: 11, height: 11, color: '#22c55e', flexShrink: 0 }} /> {text}
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 10.5, color: '#cbd5e1', textAlign: 'center', marginTop: 14, lineHeight: 1.5 }}>
                  By continuing, you agree to our Terms of Service and Privacy Policy
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showUpgradeModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-check-ring" style={{ background: "linear-gradient(135deg, #fef3c7, #fde68a)", boxShadow: "0 0 0 12px rgba(245,158,11,0.08)" }}>
              <Zap style={{ width: 32, height: 32, color: "#d97706" }} />
            </div>
            <div className="modal-chip" style={{ background: "linear-gradient(135deg, #fffbeb, #fef3c7)", border: "1px solid #fde68a", color: "#b45309" }}>
              <Check style={{ width: 11, height: 11 }} /> {existingLicenseName} Plan Active
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.03em", marginBottom: 8, marginTop: 0 }}>
              You're already on the Free Plan
            </h3>
            <p style={{ fontSize: 14, color: "#64748b", lineHeight: 1.65, marginBottom: 4, marginTop: 0 }}>
              Your <strong style={{ color: "#d97706" }}>{existingLicenseName}</strong> plan is currently active. You can't purchase the same free plan again.
            </p>
            <p style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.6, marginTop: 0, marginBottom: 20 }}>
              Want more features? Upgrade to a paid plan and unlock the full power of MeetHub.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
              {plans.filter(p => p.pricePerUser > 0).map(p => (
                <button
                  key={p.id}
                  className="modal-btn"
                  onClick={() => {
                    setShowUpgradeModal(false);
                    setActivePlan(p.id);
                    setExistingLicenseName(""); 
                    setExistingIsFreePlan(false);
                  }}
                  style={{
                    background: activePlan === p.id ? "linear-gradient(135deg, #0891b2, #06b6d4)" : "#f8fafc",
                    color: activePlan === p.id ? "white" : "#1e293b",
                    border: `1.5px solid ${activePlan === p.id ? "#0891b2" : "#e2e8f0"}`,
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "12px 16px", marginTop: 0, transition: "all 0.18s",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {p.recommended && <Star style={{ width: 13, height: 13, color: "#f59e0b" }} fill="#f59e0b" />}
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</span>
                    {p.recommended && (
                      <span style={{ fontSize: 10, fontWeight: 700, background: "linear-gradient(135deg,#0891b2,#06b6d4)", color: "white", padding: "2px 8px", borderRadius: 100 }}>
                        Popular
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 700, color: activePlan === p.id ? "white" : "#0891b2" }}>
                    ₹{p.pricePerUser}<span style={{ fontSize: 10, fontWeight: 400, opacity: 0.8 }}>/user/mo</span>
                  </span>
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button className="modal-btn" onClick={() => { setShowUpgradeModal(false); onBack(); }} style={{ background: "#f1f5f9", color: "#475569", border: "1.5px solid #e2e8f0", flex: 1, marginTop: 0 }}>
                Go Back
              </button>
              <button className="modal-btn" onClick={() => {
                  const firstPaid = plans.find(p => p.pricePerUser > 0);
                  if (firstPaid && (activePlan === "" || plans.find(p => p.id === activePlan)?.pricePerUser === 0)) {
                    setActivePlan(firstPaid.id);
                  }
                  setExistingLicenseName("");
                  setExistingIsFreePlan(false);
                  setShowUpgradeModal(false);
                }} 
                style={{ background: "linear-gradient(135deg, #0891b2, #06b6d4)", color: "white", flex: 1, boxShadow: "0 4px 14px rgba(8,145,178,0.3)", marginTop: 0 }}>
                Upgrade Plan →
              </button>
            </div>
          </div>
        </div>
      )}

      {showAlreadyActiveModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-check-ring" style={{ background: "linear-gradient(135deg, #e0f2fe, #cffafe)", boxShadow: "0 0 0 12px rgba(8,145,178,0.08)" }}>
              <Check style={{ width: 32, height: 32, color: "#0891b2" }} />
            </div>
            <div className="modal-chip" style={{ background: "linear-gradient(135deg, #f0fdff, #ecfeff)", border: "1px solid #a5f3fc", color: "#0891b2" }}>
              <Check style={{ width: 11, height: 11 }} /> {existingLicenseName} Plan
            </div>
            <h3 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", letterSpacing: "-0.03em", marginBottom: 10, marginTop: 0 }}>Plan Already Active! ✅</h3>
            <p style={{ fontSize: 14, color: "#64748b", lineHeight: 1.65, marginBottom: 4, marginTop: 0 }}>
              {planRestrictionMessage || <>You already have an active <strong style={{ color: "#0891b2" }}>{existingLicenseName}</strong> plan on your account.</>}
            </p>
            <p style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.6, marginTop: 0 }}>
              You can upgrade to a higher plan, but you cannot repurchase the same plan or move to a lower one.
            </p>
            <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
              <button className="modal-btn" onClick={() => { setShowAlreadyActiveModal(false); onBack(); }} style={{ background: "#f1f5f9", color: "#475569", border: "1.5px solid #e2e8f0", flex: 1, marginTop: 0 }}>
                Back to Plans
              </button>
              <button className="modal-btn" onClick={() => { setShowAlreadyActiveModal(false); navigate("/"); }} style={{ background: "linear-gradient(135deg, #0891b2, #06b6d4)", color: "white", flex: 1, boxShadow: "0 4px 14px rgba(8,145,178,0.3)", marginTop: 0 }}>
                Go to Home
              </button>
            </div>
          </div>
        </div>
      )}

      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-check-ring" style={{ background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)', boxShadow: '0 0 0 12px rgba(34,197,94,0.08)' }}>
              <Check style={{ width: 32, height: 32, color: '#16a34a' }} />
            </div>
            <div className="modal-chip" style={{ background: 'linear-gradient(135deg, #f0fdff, #ecfeff)', border: '1px solid #a5f3fc', color: '#0891b2' }}>
              <Check style={{ width: 11, height: 11 }} /> {currentPlan.name} Activated
            </div>
            <h3 style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em', marginBottom: 10, marginTop: 0 }}>You are all set! 🎉</h3>
            <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.65, marginBottom: 8, marginTop: 0 }}>
              Your <strong style={{ color: '#0891b2' }}>{currentPlan.name}</strong> plan is now active. Start exploring MeetHub and unlock your team productivity.
            </p>
            <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 0 }}>Redirecting to home...</p>
          </div>
        </div>
      )}
    </>
  );
}
