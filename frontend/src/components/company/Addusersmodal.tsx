import { useState, useEffect, useContext, useCallback, useRef } from "react";
import { X, Users, Plus, Minus, Info, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { AuthContext } from "../../src/context/AuthContext";
import { loadRazorpay } from "../../utils/loadRazorpay";

import {
  calculateUpgradePricing,
  initiateUserUpgrade,
  createOrderForUserUpgrade,
  verifyPayment,
  cancelUpgradeTransaction,
} from "../../api/payment";

const MAX_ADDITIONAL_USERS = 100;

interface AddUsersModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserLimit: number;
  usedSlots: number;
  planName: string;
  pricePerUser: number;
  onSuccess: () => void;
  token?: string;
}

export function AddUsersModal({
  isOpen,
  onClose,
  currentUserLimit,
  usedSlots,
  planName,
  pricePerUser,
  onSuccess,
  token: propToken
}: AddUsersModalProps) {
  const { user, license, token: contextToken, refreshLicense } = useContext(AuthContext);
  const token = propToken ?? contextToken;

  const [additionalUsers, setAdditionalUsers] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isCalculating, setIsCalculating] = useState(false);
  const [calculatedPricing, setCalculatedPricing] = useState<{
    subtotal: number;
    gst: number;
    total: number;
    breakdown?: any;
  } | null>(null);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [isPricingOptimistic, setIsPricingOptimistic] = useState(true);

  const pendingTransactionIdRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const licenseId = license?.licenseId;
  const userEmail = user?.email;

  const getOptimisticPricing = useCallback((users: number) => {
    const subtotal = parseFloat((pricePerUser * users).toFixed(2));
    const gst = parseFloat((subtotal * 0.18).toFixed(2));
    const total = parseFloat((subtotal + gst).toFixed(2));
    return { subtotal, gst, total, breakdown: null };
  }, [pricePerUser]);

  useEffect(() => {
    if (isOpen) {
      const scrollY = window.scrollY;
      document.body.style.position = "fixed";
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.overflowY = "scroll";
    } else {
      const scrollY = document.body.style.top;
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.overflowY = "";
      window.scrollTo(0, parseInt(scrollY || "0") * -1);
    }
    return () => {
      const scrollY = document.body.style.top;
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.overflowY = "";
      if (scrollY) window.scrollTo(0, parseInt(scrollY) * -1);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setAdditionalUsers(1);
      setError(null);
      setSuccessMessage(null);
      setCalculatedPricing(getOptimisticPricing(1));
      setIsPricingOptimistic(true);
      setPricingError(null);
      pendingTransactionIdRef.current = null;
    }
  }, [isOpen, getOptimisticPricing]);

  useEffect(() => {
    return () => {
      if (pendingTransactionIdRef.current && !successMessage) {
        cancelPendingTransaction(pendingTransactionIdRef.current);
      }
    };
  }, [successMessage]);

  const fetchServerPricing = useCallback(async (users: number) => {
    if (!licenseId || !userEmail || users < 1) return;
    setIsCalculating(true);
    setPricingError(null);

    try {
      const response = await calculateUpgradePricing({
        licenseId,
        newUserLimit: currentUserLimit + users,
        email: userEmail,
      });

      let pricingData = null;
      if (response.success) {
        pricingData = response.data?.pricing || response.pricing || response.data;
      }

      if (pricingData?.subtotal && pricingData?.gst && pricingData?.total) {
        setCalculatedPricing({
          subtotal: pricingData.subtotal,
          gst: pricingData.gst,
          total: pricingData.total,
          breakdown: pricingData.breakdown,
        });
        setIsPricingOptimistic(false);
      } else {
        setIsPricingOptimistic(true);
      }
    } catch (err: any) {
      setIsPricingOptimistic(true);
      if (err.message?.includes("401") || err.message?.includes("403")) {
        setPricingError("Session expired. Please refresh.");
      } else if (err.message?.includes("404")) {
        setPricingError("License not found. Please contact support.");
      }
    } finally {
      setIsCalculating(false);
    }
  }, [licenseId, userEmail, currentUserLimit]);

  useEffect(() => {
    if (!isOpen || !licenseId || !userEmail) return;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setCalculatedPricing(getOptimisticPricing(additionalUsers));
    setIsPricingOptimistic(true);
    debounceTimerRef.current = setTimeout(() => {
      fetchServerPricing(additionalUsers);
    }, 600);
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [additionalUsers, isOpen, licenseId, userEmail, getOptimisticPricing, fetchServerPricing]);

  if (!isOpen) return null;

  const newUserLimit = currentUserLimit + additionalUsers;
  const isAtMaxUsers = additionalUsers >= MAX_ADDITIONAL_USERS;

  const handleDecrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (additionalUsers > 1 && !isProcessing) setAdditionalUsers(prev => prev - 1);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (additionalUsers < MAX_ADDITIONAL_USERS && !isProcessing) setAdditionalUsers(prev => prev + 1);
  };

  const cancelPendingTransaction = async (transactionId: string) => {
    try {
      await cancelUpgradeTransaction({ transactionId });
    } catch (err) {
      console.error("Failed to cancel transaction:", err);
    }
  };

  const handleClose = () => {
    if (isProcessing) return;
    if (pendingTransactionIdRef.current && !successMessage) {
      cancelPendingTransaction(pendingTransactionIdRef.current);
    }
    onClose();
  };

  const handlePaymentSuccess = async (razorpayResponse: any) => {
    try {
      const transactionId = pendingTransactionIdRef.current;
      setSuccessMessage(`Payment successful! Adding ${additionalUsers} user${additionalUsers > 1 ? "s" : ""} to your plan...`);
      pendingTransactionIdRef.current = null;
      if (transactionId) {
        verifyPayment({
          razorpay_payment_id: razorpayResponse.razorpay_payment_id,
          razorpay_order_id: razorpayResponse.razorpay_order_id,
          razorpay_signature: razorpayResponse.razorpay_signature,
          transactionId,
        }).catch((err) => console.error("❌ Background verification failed:", err));
      }
      await refreshLicense(true);
      onSuccess();
      setTimeout(() => { setIsProcessing(false); onClose(); }, 1500);
    } catch (err: any) {
      setError("Payment completed but there was an issue. Please refresh your dashboard.");
      setTimeout(() => { setIsProcessing(false); onClose(); }, 2000);
    }
  };

  const openRazorpayModal = async (orderData: any) => {
    const razorpayLoaded = await loadRazorpay();
    if (!razorpayLoaded) {
      setError("Failed to load payment gateway. Please refresh and try again.");
      setIsProcessing(false);
      return;
    }
    const options = {
      key: orderData.key,
      order_id: orderData.orderId,
      amount: orderData.amountInPaise,
      currency: orderData.currency,
      name: planName,
      description: `Add ${additionalUsers} user${additionalUsers > 1 ? "s" : ""} to ${planName}`,
      handler: handlePaymentSuccess,
      modal: {
        ondismiss: async () => {
          if (pendingTransactionIdRef.current && !successMessage) {
            await cancelPendingTransaction(pendingTransactionIdRef.current);
            setError("Payment cancelled. You can try again when ready.");
          }
          setIsProcessing(false);
        },
      },
      prefill: { email: userEmail, name: user?.name || "" },
      theme: { color: "#3B82F6" },
    };
    const razorpay = new (window as any).Razorpay(options);
    razorpay.open();
  };

  const createPaymentOrder = async (transactionId: string) => {
    try {
      const response = await createOrderForUserUpgrade({ transactionId });
      if (!response.success) throw new Error(response.message || "Failed to create payment order");
      const orderData = response.data || response;
      if (!orderData.key || !orderData.orderId) throw new Error("Invalid order data received from server");
      await openRazorpayModal(orderData);
    } catch (err: any) {
      setError(err.message || "Failed to create payment order");
      setIsProcessing(false);
    }
  };

  const handleAddUsers = async () => {
    if (!licenseId || !userEmail) { setError("Missing license or user information"); return; }
    if (!calculatedPricing) { setError("Unable to calculate pricing. Please refresh the page."); return; }
    setIsProcessing(true);
    setError(null);
    try {
      const data = await initiateUserUpgrade({ licenseId, newUserLimit, email: userEmail });
      if (data.success && data.transactionId) {
        pendingTransactionIdRef.current = data.transactionId;
        await createPaymentOrder(data.transactionId);
      } else {
        throw new Error(data.message || "Failed to initiate upgrade");
      }
    } catch (err: any) {
      setError(err.message || "Failed to initiate upgrade. Please try again.");
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 px-4 py-4"
      style={{ overflowY: "auto" }}
    >
      <div className="fixed inset-0" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full my-auto" style={{ maxWidth: 720 }}>

        {/* ── Header ── */}
        <div
          className="bg-gradient-to-r from-blue-600 to-purple-600 flex items-center justify-between"
          style={{
            borderTopLeftRadius: "1rem",
            borderTopRightRadius: "1rem",
            minHeight: "68px",
            padding: "0 1.25rem",
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center flex-shrink-0 bg-white/20 rounded-xl"
              style={{ height: 40, width: 40 }}
            >
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-base leading-tight">Add more users</h3>
              <p className="text-blue-100 text-xs mt-0.5">{planName} Plan</p>
            </div>
          </div>

          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="h-8 w-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0 ml-4"
          >
            <X className="h-4 w-4 text-white" />
          </button>
        </div>

        {/* Success banner */}
        {successMessage && (
          <div className="mx-5 mt-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-start gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-green-800 text-sm font-medium">{successMessage}</p>
          </div>
        )}

        {/* ── Two-column body ── */}
        <div className="p-5 grid grid-cols-2 gap-4">

          {/* Left column */}
          <div className="flex flex-col gap-3">

            {/* Current plan status */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-3">
              <Info className="h-4 w-4 text-blue-600 flex-shrink-0" />
              <div>
                <p className="text-blue-900 font-medium text-xs">Current plan status</p>
                <p className="text-blue-700 text-xs">{usedSlots} of {currentUserLimit} slots used</p>
              </div>
            </div>

            {/* User counter */}
            <div>
              <label className="block text-gray-600 text-xs font-medium mb-1.5">
                How many users do you want to add?
              </label>
              <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-xl p-2">
                <button
                  type="button"
                  onMouseDown={handleDecrement}
                  disabled={additionalUsers <= 1 || isProcessing}
                  className="h-9 w-9 bg-white border border-gray-200 rounded-lg flex items-center justify-center shadow-sm disabled:opacity-50 disabled:cursor-not-allowed select-none"
                >
                  <Minus className="h-4 w-4 text-gray-700" />
                </button>
                <div className="text-center select-none">
                  <div className="text-2xl font-bold text-gray-900 tabular-nums">{additionalUsers}</div>
                  <p className="text-xs text-gray-500">user{additionalUsers > 1 ? "s" : ""}</p>
                </div>
                <button
                  type="button"
                  onMouseDown={handleIncrement}
                  disabled={isProcessing || isAtMaxUsers}
                  className="h-9 w-9 bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed select-none"
                >
                  <Plus className="h-4 w-4 text-white" />
                </button>
              </div>
              {isAtMaxUsers && (
                <p className="text-amber-600 text-xs mt-1.5 text-center">
                  Maximum {MAX_ADDITIONAL_USERS} users per upgrade. Contact support for larger requests.
                </p>
              )}
            </div>

            {/* New user limit */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-3 flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-xs">New user limit</p>
                <p className="text-xl font-bold text-gray-900 tabular-nums">{newUserLimit} users</p>
              </div>
              <div
                className="h-9 w-9 rounded-lg flex items-center justify-center"
                style={{ background: "linear-gradient(to right, #9333ea, #2563eb)" }}
              >
                <Users className="h-4 w-4 text-white" />
              </div>
            </div>

            {/* Note */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5">
              <p className="text-amber-800 text-xs leading-relaxed">
                <strong>Note:</strong> Additional users will be billed at ₹{pricePerUser}/user/month.
                Your license will be updated immediately after payment confirmation.
              </p>
            </div>
          </div>

          {/* Right column — pricing + actions */}
          <div className="flex flex-col bg-gray-50 border border-gray-200 rounded-xl p-4">
            <p className="text-gray-700 text-xs font-semibold uppercase tracking-wide mb-3">Pricing summary</p>

            {!calculatedPricing ? (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-amber-800 text-xs">Pricing unavailable. Please refresh the page.</p>
              </div>
            ) : (
              <>
                {calculatedPricing.breakdown && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-2.5 mb-3">
                    <p className="text-green-800 text-xs font-medium">✨ Pro-rated pricing based on remaining license period</p>
                    <p className="text-green-700 text-xs mt-0.5">{calculatedPricing.breakdown.calculationMethod}</p>
                  </div>
                )}

                {/* Line items */}
                <div className="flex flex-col gap-0 flex-1">
                  {[
                    { label: "Price per user/month", value: `₹${pricePerUser}` },
                    { label: "Additional users", value: `×${additionalUsers}` },
                    { label: "Subtotal", value: `₹${calculatedPricing.subtotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` },
                    { label: "GST (18%)", value: `₹${calculatedPricing.gst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex justify-between items-center py-2 border-b border-gray-200 last:border-0">
                      <span className="text-xs text-gray-500">{label}</span>
                      <span className="text-xs font-medium text-gray-800 tabular-nums">{value}</span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="flex justify-between items-center border-t-2 border-gray-200 pt-3 mt-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-900 font-semibold text-sm">Total</span>
                    {isCalculating && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
                    {!isCalculating && isPricingOptimistic && (
                      <span className="text-xs text-gray-400 italic">est.</span>
                    )}
                  </div>
                  <span
                    className="text-2xl font-bold tabular-nums transition-colors duration-200"
                    style={{ color: isPricingOptimistic ? "#9ca3af" : "#2563eb" }}
                  >
                    ₹{calculatedPricing.total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </span>
                </div>

                {pricingError && (
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                    <p className="text-amber-600 text-xs">{pricingError} — showing estimate.</p>
                  </div>
                )}
              </>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 mt-3">
                <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-xs">{error}</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2.5 mt-auto pt-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={isProcessing}
                className="flex-1 px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white text-xs rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddUsers}
                disabled={isProcessing || !licenseId || !userEmail || !!successMessage || !calculatedPricing}
                className="flex-[2] px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white text-xs rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 font-medium"
              >
                {isProcessing ? (
                  <><Loader2 className="h-4 w-4 animate-spin" />Processing...</>
                ) : (
                  <><Plus className="h-4 w-4" />Add users</>
                )}
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}