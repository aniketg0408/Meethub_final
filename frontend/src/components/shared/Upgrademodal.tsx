import React, { useEffect, useState } from "react";
import { purchaseLicense } from "../../api/license";
import { createOrder, verifyPayment } from "../../api/payment";
import type { BillingCycle } from "../../api/payment";
import { loadRazorpay } from "../../utils/loadRazorpay";
import { toast } from "sonner";

// ── Types ──────────────────────────────────────────────────────────────────────

interface UpgradeQuote {
  originalSubtotal: number;   // plan base price before credit
  creditApplied: number;      // prorated credit from old plan
  adjustedSubtotal: number;   // after credit, before GST
  gst: number;
  finalAmount: number;        // total charged
  isUpgrade: boolean;
  carriedUsers: number;       // users carried forward from old plan
  newUserLimit: number;       // final user count on new plan
  bonusUsers: number;         // extra users awarded because credit > plan price
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function buildQuoteFromOrder(order: any, selectedPlanUserLimit: number): UpgradeQuote {
  const originalSubtotal: number =
    order.originalAmount != null && order.originalAmount > 0
      ? Number(order.originalAmount)
      : Number((order.amount / 1.18).toFixed(2));

  const creditApplied: number  = Number(order.creditApplied  ?? 0);
  const adjustedSubtotal: number = Math.max(originalSubtotal - creditApplied, 0);
  const gst: number             = Number((adjustedSubtotal * 0.18).toFixed(2));
  const finalAmount: number     = Number(order.amount);

  // Users carried from the old plan (backend sends this)
  const carriedUsers: number = Number(order.carriedUsers ?? 0);

  // Final user count the backend resolved
  const newUserLimit: number = Number(
    order.newUserLimit ?? order.resolvedUserLimit ?? selectedPlanUserLimit
  );

  // Extra "bonus" users awarded when credit > plan price
  // Backend handles this, but we surface it in the UI
  const bonusUsers: number = Number(order.bonusUsers ?? 0);

  return {
    originalSubtotal,
    creditApplied,
    adjustedSubtotal,
    gst,
    finalAmount,
    isUpgrade: Boolean(order.isUpgrade),
    carriedUsers,
    newUserLimit,
    bonusUsers,
  };
}

function formatINR(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

// ── Props ──────────────────────────────────────────────────────────────────────

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPlan: {
    id: string;
    name: string;
    pricePerUser: number;
    userLimit: number;   // base user limit of the new plan (e.g. Business = 7)
  } | null;
  userEmail: string;
  userName: string;
  lmsUserId: string;
  setLmsUserId: (id: string) => void;
  billingCycle: string;
  isCurrentPlan: (planName: string) => boolean;
  onSuccess: () => void;
}

export function UpgradeModal({
  isOpen,
  onClose,
  selectedPlan,
  userEmail,
  userName,
  lmsUserId,
  setLmsUserId,
  billingCycle,
  isCurrentPlan,
  onSuccess,
}: UpgradeModalProps) {
  const [quote, setQuote]               = useState<UpgradeQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [quoteError, setQuoteError]     = useState<string | null>(null);
  const [busy, setBusy]                 = useState(false);

  // ── Fetch quote when modal opens ───────────────────────────────────────────
  useEffect(() => {
    if (isOpen && selectedPlan) {
      setQuote(null);
      setQuoteError(null);
      fetchQuote(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedPlan?.id, billingCycle]);

  async function fetchQuote(retryCount = 0) {
    if (!selectedPlan || !userEmail) {
      setQuoteError("Missing user info. Please refresh and try again.");
      return;
    }

    setLoadingQuote(true);
    setQuoteError(null);

    try {
      // ── Step 1: purchaseLicense creates a pending transaction ──────────────
      // Backend returns flat object (no success wrapper):
      //   { userId, transactionId, licenseType, email, orderId, billingCycle }
      const purchaseRes = await purchaseLicense({
        name: userName,
        email: userEmail,
        licenseId: selectedPlan.id,
        billingCycle: billingCycle || "monthly",
        amount: 0,
        currency: "INR",
      });

      // Treat as success if transactionId OR orderId exists
      if (!purchaseRes?.transactionId && !purchaseRes?.orderId) {
        throw new Error(purchaseRes?.message ?? "Failed to initiate purchase");
      }

      // Fields are at top level (no .data wrapper)
      const transactionId: string = purchaseRes.transactionId;
      const resolvedUserId: string = purchaseRes.userId ?? lmsUserId;

      if (!transactionId) throw new Error("Transaction ID missing from response");
      if (!resolvedUserId) throw new Error("Could not resolve user ID. Please try again.");
      if (!lmsUserId) setLmsUserId(resolvedUserId);

      // ── Step 2: createOrder returns real pricing including upgrade credit ──
      const orderRes = await createOrder({
        userId: resolvedUserId,
        licenseId: selectedPlan.id,
        billingCycle: (billingCycle || "monthly") as BillingCycle,
        amount: 0,
      });

      // Retry if backend says no pending transaction yet
      if (orderRes?.code === "NO_PENDING_TRANSACTION") {
        if (retryCount < 2) {
          await new Promise((r) => setTimeout(r, 1000 * (retryCount + 1)));
          return fetchQuote(retryCount + 1);
        }
        throw new Error("Session expired. Please close and try again.");
      }

      // Handle backend business-rule errors
      if (orderRes?.message && !orderRes?.orderId) {
        const c = orderRes?.error ?? orderRes?.code ?? "";
        if (c === "DOWNGRADE_NOT_ALLOWED")
          throw new Error("Downgrade is not allowed while your current plan is active.");
        if (c === "DUPLICATE_PLAN_NOT_ALLOWED")
          throw new Error("You already have this plan active.");
        throw new Error(orderRes.message);
      }

      if (!orderRes?.orderId || orderRes?.amount == null)
        throw new Error("Invalid order response — missing orderId or amount.");

      // ── Build quote from backend response ──────────────────────────────────
      // orderRes shape:
      //   { key, orderId, amount, amountInPaise, currency, transactionId?,
      //     isUpgrade, creditApplied, originalAmount,
      //     carriedUsers?, newUserLimit?, bonusUsers? }
      const q = buildQuoteFromOrder(orderRes, selectedPlan.userLimit);
      setQuote(q);

      // Store for confirmPayment()
      (window as any).__pendingOrder = {
        transactionId,          // from purchaseLicense
        orderId:    orderRes.orderId,
        key:        orderRes.key,
        amount:     orderRes.amount,
        amountInPaise: orderRes.amountInPaise,
        currency:   orderRes.currency ?? "INR",
      };
    } catch (err: any) {
      console.error("fetchQuote error:", err?.response?.data ?? err);
      const msg =
        err?.response?.data?.message ??
        err?.message ??
        "Failed to load pricing. Please try again.";
      setQuoteError(msg);
      toast.error(msg);
    } finally {
      setLoadingQuote(false);
    }
  }

  // ── Open Razorpay ──────────────────────────────────────────────────────────
  async function confirmPayment() {
    if (!selectedPlan || !quote) return;
    setBusy(true);
    try {
      const ok = await loadRazorpay();
      if (!ok) throw new Error("Razorpay SDK failed to load.");

      const pendingOrder = (window as any).__pendingOrder;
      if (!pendingOrder?.orderId)
        throw new Error("Order not found. Please close and try again.");

      const rzp = new (window as any).Razorpay({
        key:        pendingOrder.key,
        amount:     pendingOrder.amountInPaise,
        currency:   pendingOrder.currency,
        name:       "MeetHub",
        description: `${selectedPlan.name} · ${billingCycle}`,
        order_id:   pendingOrder.orderId,
        prefill:    { email: userEmail, name: userName },
        theme:      { color: "#2563eb" },
        modal: {
          ondismiss: () => {
            setBusy(false);
            toast.info("Payment cancelled.");
          },
        },
        handler: async (rzpRes: any) => {
          try {
            await verifyPayment({
              transactionId:        pendingOrder.transactionId,
              razorpay_payment_id:  rzpRes.razorpay_payment_id,
              razorpay_order_id:    rzpRes.razorpay_order_id,
              razorpay_signature:   rzpRes.razorpay_signature,
            });
            toast.success(
              `${quote.isUpgrade ? "Upgraded" : "Subscribed"} to ${selectedPlan.name} successfully!`,
              { duration: 5000 }
            );
            delete (window as any).__pendingOrder;
            onSuccess();
            onClose();
          } catch {
            toast.error(
              `Payment verification failed. Contact support with ref: ${pendingOrder.transactionId}`,
              { duration: 8000 }
            );
          } finally {
            setBusy(false);
          }
        },
      });
      rzp.open();
    } catch (e: any) {
      toast.error(e?.message ?? "Payment failed. Please try again.");
      setBusy(false);
    }
  }

  // ── Scroll lock ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      const scrollY = window.scrollY;
      document.body.style.position  = "fixed";
      document.body.style.top       = `-${scrollY}px`;
      document.body.style.left      = "0";
      document.body.style.right     = "0";
      document.body.style.overflowY = "scroll";
    } else {
      const scrollY = document.body.style.top;
      document.body.style.position  = "";
      document.body.style.top       = "";
      document.body.style.left      = "";
      document.body.style.right     = "";
      document.body.style.overflowY = "";
      window.scrollTo(0, parseInt(scrollY || "0") * -1);
    }
    return () => {
      const scrollY = document.body.style.top;
      document.body.style.position  = "";
      document.body.style.top       = "";
      document.body.style.left      = "";
      document.body.style.right     = "";
      document.body.style.overflowY = "";
      if (scrollY) window.scrollTo(0, parseInt(scrollY) * -1);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setBusy(false);
      delete (window as any).__pendingOrder;
    }
  }, [isOpen]);

  if (!isOpen || !selectedPlan) return null;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4"
      style={{ overflowY: "auto" }}
    >
      <style>{`
        @keyframes modal-popup {
          from { opacity: 0; transform: scale(0.95) translateY(-12px); }
          to   { opacity: 1; transform: scale(1)    translateY(0); }
        }
        .animate-modal-popup { animation: modal-popup 0.2s ease-out; }
        .modal-scrollbar::-webkit-scrollbar { width: 6px; }
        .modal-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .modal-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(156,163,175,0.5); border-radius: 3px;
        }
        .modal-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(156,163,175,0.7);
        }
      `}</style>

      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal card */}
      <div className="relative w-full max-w-2xl my-auto bg-white rounded-3xl shadow-2xl z-50 flex flex-col overflow-hidden animate-modal-popup">

        {/* Header */}
        <div className="px-6 sm:px-8 py-5 sm:py-6 bg-blue-600 text-white shrink-0">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight truncate">
                Update Subscription
              </h3>
              <p className="text-blue-100 mt-1 font-medium text-sm sm:text-base truncate">
                {isCurrentPlan(selectedPlan.name) ? "Renew" : "Upgrade to"}:{" "}
                <span className="text-white ml-1">{selectedPlan.name}</span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white text-2xl transition-transform hover:scale-110 shrink-0 w-8 h-8 flex items-center justify-center"
              aria-label="Close modal"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div
          className="modal-scrollbar flex-1 overflow-y-auto overscroll-contain"
          style={{ maxHeight: "calc(100dvh - 200px)", scrollbarWidth: "thin", scrollbarColor: "rgba(156,163,175,0.5) transparent" }}
        >
          <div className="px-6 sm:px-8 py-6 space-y-6">

            {/* Loading */}
            {loadingQuote && (
              <div className="flex flex-col items-center justify-center py-14 gap-3">
                <svg className="w-8 h-8 animate-spin text-blue-500" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                <p className="text-sm text-gray-500 font-medium">Calculating your price…</p>
              </div>
            )}

            {/* Error */}
            {!loadingQuote && quoteError && (
              <div className="flex flex-col items-center justify-center py-10 gap-3 text-center">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                  <span className="text-red-500 text-xl">⚠️</span>
                </div>
                <p className="text-sm font-semibold text-gray-700">Failed to load pricing</p>
                <p className="text-xs text-gray-400 px-4">{quoteError}</p>
                <button
                  onClick={() => fetchQuote()}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  Try again
                </button>
              </div>
            )}

            {/* Quote */}
            {!loadingQuote && !quoteError && quote && (
              <>
                {/* Billing cycle badge */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Billing cycle</span>
                  <span className="text-xs font-semibold bg-gray-100 text-gray-700 px-3 py-1 rounded-full capitalize">
                    {billingCycle}
                  </span>
                </div>

                <hr className="border-gray-100" />

                {/* ── User limit section ───────────────────────────────── */}
                <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 space-y-1.5">
                  <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
                    👥 User Seats on New Plan
                  </p>

                  <div className="flex justify-between text-sm text-blue-800 font-medium">
                    <span>{selectedPlan.name} base seats</span>
                    <span>{selectedPlan.userLimit} users</span>
                  </div>

                  {/* Carried users from previous plan */}
                  {quote.isUpgrade && quote.carriedUsers > 0 && (
                    <div className="flex justify-between text-sm text-blue-700">
                      <span>Carried over from previous plan</span>
                      <span>+{quote.carriedUsers} users</span>
                    </div>
                  )}

                  {/* Bonus users when credit exceeds plan price */}
                  {quote.isUpgrade && quote.bonusUsers > 0 && (
                    <div className="flex justify-between text-sm text-amber-700 font-medium">
                      <span>🎁 Bonus seats (credit &gt; plan cost)</span>
                      <span>+{quote.bonusUsers} users</span>
                    </div>
                  )}

                  <hr className="border-blue-200 my-1" />

                  <div className="flex justify-between text-sm font-bold text-blue-900">
                    <span>Total seats you'll have</span>
                    <span>{quote.newUserLimit} users</span>
                  </div>
                </div>

                <hr className="border-gray-100" />

                {/* Plan + base price */}
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">
                      {selectedPlan.name} ({selectedPlan.userLimit} base user{selectedPlan.userLimit > 1 ? "s" : ""})
                    </span>
                    <span className="font-medium text-gray-800">{formatINR(quote.originalSubtotal)}</span>
                  </div>

                  {/* Upgrade credit */}
                  {quote.isUpgrade && quote.creditApplied > 0 && (
                    <>
                      <hr className="border-dashed border-gray-200" />
                      <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 space-y-1">
                        <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
                          💰 Upgrade Credit Applied
                        </p>
                        <div className="flex justify-between text-amber-700 font-medium text-sm">
                          <span>Prorated credit from current plan</span>
                          <span>− {formatINR(quote.creditApplied)}</span>
                        </div>
                        {quote.bonusUsers > 0 && (
                          <p className="text-xs text-amber-600 mt-1">
                            Your credit exceeded the plan cost, so we added {quote.bonusUsers} extra seat{quote.bonusUsers > 1 ? "s" : ""} instead.
                          </p>
                        )}
                      </div>
                    </>
                  )}

                  <hr className="border-gray-100" />

                  {/* Subtotal after credit */}
                  <div className="flex justify-between font-medium text-gray-700">
                    <span>Subtotal{quote.isUpgrade && quote.creditApplied > 0 ? " after credit" : ""}</span>
                    <span>{formatINR(quote.adjustedSubtotal)}</span>
                  </div>

                  {/* GST */}
                  <div className="flex justify-between text-gray-400 text-xs">
                    <span>GST (18%)</span>
                    <span>+ {formatINR(quote.gst)}</span>
                  </div>
                </div>

                <hr className="border-gray-200" />

                {/* Grand total */}
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-700 text-sm sm:text-base">Total Payable</span>
                  <span className="text-xl sm:text-2xl font-black text-gray-900">{formatINR(quote.finalAmount)}</span>
                </div>

                <p className="flex items-center justify-center gap-1.5 text-xs text-gray-400">
                  🔒 Secured by Razorpay · Cancel anytime
                </p>
              </>
            )}

            <div className="h-2" />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 sm:px-8 py-4 sm:py-5 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-gray-50/50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="order-2 sm:order-1 px-6 py-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl font-bold transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmPayment}
            disabled={busy || loadingQuote || !quote}
            className="order-1 sm:order-2 px-8 sm:px-10 py-3 sm:py-4 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-black shadow-lg shadow-blue-200 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {busy
              ? "Processing…"
              : quote
              ? `Pay ${formatINR(quote.finalAmount)} & ${quote.isUpgrade ? "Upgrade" : "Subscribe"}`
              : "Confirm & Pay"}
          </button>
        </div>
      </div>
    </div>
  );
}