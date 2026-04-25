import { useContext, useEffect, useState } from "react";
import { Check, RefreshCw, Sparkles, Crown, Calendar, CreditCard, Download, FileText, X, AlertCircle, Eye } from "lucide-react";
import { AuthContext } from "../../src/context/AuthContext";
import { UpgradeModal } from "../shared/Upgrademodal";
import { getMyTransactions, downloadInvoice } from "../../api/payment";
import { TransactionLoadingSpinner } from "../shared/AuthLoadingSpinner";
import { InvoicePreviewModal } from "../shared/Invoicepreviewmodal";
import { AlertPopup } from "../AlertPopup";

interface BillingProps {
  userEmail?: string;
}

interface RawLicense {
  _id: string;
  licenseType: {
    _id: string;
    name: string;
    price: {
      amount: number;
      currency: string;
      billingPeriod: string;
    };
    features: {
      featureSlug?: string;
      uiLabel?: string;
      value?: any;
    }[];
  };
}

interface Transaction {
  _id: string;
  plan: string;
  billingCycle: string;
  amount: number;
  status: string;
  createdAt: string;
}

export function Billing({ userEmail }: BillingProps) {
  const { user, license, licenseLoading, refreshLicense, getCurrentUserLimit, token } =
    useContext(AuthContext);

  const maxUsers   = getCurrentUserLimit();
  const PRODUCT_ID = "69589df2e70228ef3c25f26a";
  const PLAN_ORDER: Record<string, number> = {
    starter: 1, professional: 2, pro: 2, business: 3, enterprise: 4,
  };

  const [selectedPlan, setSelectedPlan] = useState<{
    id: string; name: string; pricePerUser: number; userLimit: number;
  } | null>(null);

  const [licenses,         setLicenses]         = useState<RawLicense[]>([]);
  const [plansLoading,     setPlansLoading]     = useState(true);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [lmsUserId,        setLmsUserId]        = useState<string>("");

  const [showTransactionsModal, setShowTransactionsModal] = useState(false);
  const [transactions,          setTransactions]          = useState<Transaction[]>([]);
  const [transactionsLoading,   setTransactionsLoading]   = useState(false);
  const [transactionsError,     setTransactionsError]     = useState<string | null>(null);

  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showInvoicePreview,   setShowInvoicePreview]   = useState(false);

  const [alert, setAlert] = useState<{ message: string; type?: "success" | "error" | "info" } | null>(null);

  useEffect(() => {
    if (license?.ownerUserId && !lmsUserId) setLmsUserId(license.ownerUserId);
  }, [license?.ownerUserId]);

  useEffect(() => {
    if (showUpgradeModal || showTransactionsModal || showInvoicePreview) {
      document.body.style.overflow = "hidden";
      document.body.style.height   = "100vh";
    } else {
      document.body.style.overflow = "";
      document.body.style.height   = "";
    }
    return () => { document.body.style.overflow = ""; document.body.style.height = ""; };
  }, [showUpgradeModal, showTransactionsModal, showInvoicePreview]);

  useEffect(() => {
    const fetchPlans = async () => {
      setPlansLoading(true);
      try {
        const res  = await fetch(`https://license-system-v6ht.onrender.com/api/license/licenses-by-product/${PRODUCT_ID}`);
        const data = await res.json();
        setLicenses(data?.success && Array.isArray(data.licenses) ? data.licenses : []);
      } catch (e) {
        console.error("Error fetching plans:", e);
        setLicenses([]);
      } finally {
        setPlansLoading(false);
      }
    };
    fetchPlans();
  }, []);

  const fetchTransactions = async () => {
    if (!license?.ownerUserId) { setTransactionsError("User ID not available"); return; }
    setTransactionsLoading(true);
    setTransactionsError(null);
    try {
      const res = await getMyTransactions(license.ownerUserId);
      setTransactions(res.transactions || []);
    } catch (e) {
      setTransactionsError(e instanceof Error ? e.message : "Failed to load transactions");
    } finally {
      setTransactionsLoading(false);
    }
  };

  const handleViewInvoices  = () => { fetchTransactions(); setShowTransactionsModal(true); };
  const handleViewInvoice   = (t: Transaction) => { setSelectedTransaction(t); setShowInvoicePreview(true); setShowTransactionsModal(false); };
  const handleDownloadInvoice = (id: string) => downloadInvoice(id);

  const formatBillingPeriod = (p?: string) => p ? p.charAt(0).toUpperCase() + p.slice(1) : "Monthly";

  const getCurrentPlanPriceDisplay = (): string => {
    if (!license?.licenseTypeId?.price) return "₹0/month";
    const { amount, billingPeriod } = license.licenseTypeId.price;
    return `₹${amount * getCurrentUserLimit()}/${billingPeriod}`;
  };

  const isCurrentPlan = (planName: string): boolean =>
    !!license?.licenseTypeId && planName.toLowerCase() === license.licenseTypeId.name.toLowerCase();

  const handleRefreshLicense = () => refreshLicense(true);

  const formatDate = (s: string) =>
    new Date(s).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 }).format(n);

  const loading = licenseLoading || plansLoading;

  if (loading && !license && licenses.length === 0) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "400px" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 40, height: 40, border: "3px solid #e2e8f0", borderTop: "3px solid #0ea5e9", borderRadius: "50%", animation: "spin 0.8s linear infinite", margin: "0 auto 12px" }} />
          <p style={{ color: "#94a3b8", fontSize: 13 }}>Loading billing details…</p>
        </div>
      </div>
    );
  }

  const plans = [...licenses]
    .sort((a, b) => {
      const aO = PLAN_ORDER[a.licenseType.name.toLowerCase()] ?? 99;
      const bO = PLAN_ORDER[b.licenseType.name.toLowerCase()] ?? 99;
      return aO - bO;
    })
    .map((raw) => {
      const pricePerUser = raw.licenseType.price.amount;
      let userLimit      = 1;
      const features     = raw.licenseType.features;
      if (Array.isArray(features)) {
        const f = features.find((f: any) => f.featureSlug === "user-limit");
        if (f?.value) userLimit = f.value;
      } else if (features && typeof features === "object") {
        if ((features as any)["user-limit"]) userLimit = (features as any)["user-limit"];
      }
      const resolvedFeatures = Array.isArray(features)
        ? features.filter((f: any) => f.featureSlug !== "user-limit").map((f) => f.uiLabel).filter(Boolean)
        : [];
      return {
        id:           raw._id,
        name:         raw.licenseType.name,
        pricePerUser,
        userLimit,
        monthlyPrice: pricePerUser * userLimit,
        priceText:    pricePerUser === 0 ? "Free" : `₹${pricePerUser}`,
        period:       raw.licenseType.price.billingPeriod,
        highlighted:  raw.licenseType.name.toLowerCase().includes("professional"),
        features:     resolvedFeatures,
      };
    });

  const openUpgradeModal = (plan: { id: string; name: string; pricePerUser: number; userLimit: number }) => {
    setSelectedPlan(plan);
    setShowUpgradeModal(true);
  };

  /* ── accent palette ── */
  const C = {
    navy:       "#0a1628",
    navyMid:    "#132040",
    sky:        "#0ea5e9",
    skyDim:     "rgba(14,165,233,0.10)",
    skyGlow:    "rgba(14,165,233,0.22)",
    indigo:     "#6366f1",
    indigoDim:  "rgba(99,102,241,0.10)",
    border:     "#e4e9f0",
    surface:    "#ffffff",
    surface2:   "#f6f8fb",
    bg:         "#f0f4fa",
    textPri:    "#0a1628",
    textSec:    "#4b5a6e",
    textMuted:  "#8c98aa",
    green:      "#10b981",
    greenDim:   "rgba(16,185,129,0.12)",
    amber:      "#f59e0b",
    amberDim:   "rgba(245,158,11,0.12)",
    red:        "#ef4444",
    redDim:     "rgba(239,68,68,0.10)",
  };

  const card: React.CSSProperties = {
    background: C.surface,
    borderRadius: 16,
    border: `1px solid ${C.border}`,
    boxShadow: "0 1px 4px rgba(10,22,40,0.06), 0 4px 16px rgba(10,22,40,0.04)",
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'DM Sans', system-ui, sans-serif", color: C.textPri }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=Syne:wght@700;800&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes dotPulse { 0%,80%,100%{transform:scale(0.6);opacity:0.4} 40%{transform:scale(1);opacity:1} }
        .bl-dot { width:4px;height:4px;background:white;border-radius:50%;display:inline-block;animation:dotPulse 1.2s infinite ease-in-out; }
        .bl-dot:nth-child(2){animation-delay:.2s} .bl-dot:nth-child(3){animation-delay:.4s}
        .bl-card-hover { transition: box-shadow 0.2s, transform 0.2s, border-color 0.2s; }
        .bl-card-hover:hover { box-shadow: 0 6px 24px rgba(10,22,40,0.10); transform: translateY(-2px); border-color: rgba(14,165,233,0.25) !important; }
        .bl-plan-hover { transition: box-shadow 0.2s, transform 0.18s, border-color 0.2s; }
        .bl-plan-hover:hover { box-shadow: 0 8px 28px rgba(10,22,40,0.10); transform: translateY(-3px); border-color: rgba(14,165,233,0.4) !important; }
        .bl-btn-primary { transition: opacity 0.18s, box-shadow 0.18s; }
        .bl-btn-primary:hover:not(:disabled) { opacity: 0.88; box-shadow: 0 6px 18px rgba(14,165,233,0.35); }
        .bl-btn-ghost { transition: background 0.15s, border-color 0.15s, color 0.15s; }
        .bl-btn-ghost:hover { background: #f0f4fa !important; border-color: #c8d4e0 !important; }
        .bl-tx-row { transition: background 0.15s, border-color 0.15s; cursor: pointer; }
        .bl-tx-row:hover { background: #f6f9fd !important; border-color: rgba(14,165,233,0.25) !important; }
        .bl-icon-btn { transition: background 0.15s; border-radius: 8px; }
        .bl-icon-btn:hover { background: rgba(14,165,233,0.1); }
        .bl-chip { transition: background 0.15s, border-color 0.15s; }
        .bl-chip:hover { background: rgba(14,165,233,0.08); border-color: rgba(14,165,233,0.4) !important; }
        .bl-animate { animation: fadeUp 0.4s ease both; }
      `}</style>

      {/* ── Invoice Preview ── */}
      <InvoicePreviewModal
        transaction={selectedTransaction}
        isOpen={showInvoicePreview}
        onClose={() => setShowInvoicePreview(false)}
      />

      {/* ── Transactions Modal ── */}
      {showTransactionsModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(10,22,40,0.45)", backdropFilter: "blur(6px)" }}>
          <div style={{ ...card, width: "100%", maxWidth: 680, maxHeight: "82vh", display: "flex", flexDirection: "column", animation: "fadeUp 0.25s ease" }}>
            {/* Modal header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 9, background: C.skyDim, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <FileText size={16} color={C.sky} />
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: C.textPri, fontFamily: "'Syne', sans-serif" }}>Transaction History</p>
                  <p style={{ margin: 0, fontSize: 11, color: C.textMuted }}>All past invoices and payments</p>
                </div>
              </div>
              <button onClick={() => setShowTransactionsModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 6, borderRadius: 8, color: C.textMuted, display: "flex" }}
                className="bl-icon-btn">
                <X size={15} />
              </button>
            </div>

            {/* Modal body */}
            <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px" }}>
              {transactionsLoading ? (
                <TransactionLoadingSpinner />
              ) : transactionsError ? (
                <div style={{ background: C.redDim, border: `1px solid rgba(239,68,68,0.2)`, borderRadius: 12, padding: "20px 16px", textAlign: "center" }}>
                  <AlertCircle size={28} color={C.red} style={{ marginBottom: 8 }} />
                  <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 600, color: C.red }}>Failed to load transactions</p>
                  <p style={{ margin: "0 0 12px", fontSize: 12, color: "#b91c1c" }}>{transactionsError}</p>
                  <button onClick={fetchTransactions} style={{ padding: "6px 16px", background: C.red, color: "#fff", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                    Try Again
                  </button>
                </div>
              ) : transactions.length === 0 ? (
                <div style={{ textAlign: "center", padding: "32px 16px" }}>
                  <FileText size={36} color={C.border} style={{ marginBottom: 10 }} />
                  <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 600, color: C.textSec }}>No transactions yet</p>
                  <p style={{ margin: 0, fontSize: 12, color: C.textMuted }}>Your payment history will appear here once you make your first purchase.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {transactions.map((t) => (
                    <div key={t._id} className="bl-tx-row"
                      style={{ background: C.surface2, borderRadius: 12, padding: "10px 14px", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}
                      onClick={() => handleViewInvoice(t)}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: C.surface, boxShadow: "0 1px 4px rgba(0,0,0,0.07)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <CreditCard size={14} color={C.sky} />
                        </div>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: C.textPri }}>{t.plan} Plan</span>
                            <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20,
                              background: t.status === "PAYMENT_VERIFIED" ? C.greenDim : C.amberDim,
                              color: t.status === "PAYMENT_VERIFIED" ? "#047857" : "#92400e" }}>
                              {t.status === "PAYMENT_VERIFIED" ? "Paid" : t.status}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                            <span style={{ fontSize: 11, color: C.textMuted }}>{formatDate(t.createdAt)}</span>
                            <span style={{ width: 3, height: 3, borderRadius: "50%", background: C.border, display: "inline-block" }} />
                            <span style={{ fontSize: 11, color: C.textMuted, textTransform: "capitalize" }}>{t.billingCycle}</span>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: C.textPri }}>{formatCurrency(t.amount)}</span>
                        <button onClick={(e) => { e.stopPropagation(); handleViewInvoice(t); }}
                          className="bl-icon-btn" title="View Invoice"
                          style={{ background: "none", border: "none", cursor: "pointer", padding: 6, color: C.sky, display: "flex" }}>
                          <Eye size={14} />
                        </button>
                        {t.status === "PAYMENT_VERIFIED" && (
                          <button onClick={(e) => { e.stopPropagation(); handleDownloadInvoice(t._id); }}
                            className="bl-icon-btn" title="Download Invoice"
                            style={{ background: "none", border: "none", cursor: "pointer", padding: 6, color: C.sky, display: "flex" }}>
                            <Download size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ borderTop: `1px solid ${C.border}`, padding: "10px 20px", display: "flex", justifyContent: "flex-end" }}>
              <button onClick={() => setShowTransactionsModal(false)} className="bl-btn-ghost"
                style={{ padding: "7px 16px", background: C.surface2, border: `1px solid ${C.border}`, borderRadius: 9, fontSize: 12, fontWeight: 600, color: C.textSec, cursor: "pointer", fontFamily: "inherit" }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Page body ── */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px 56px" }}>

        {/* ── Page header ── */}
        <div className="bl-animate" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 24 }}>
          <div>
            <span style={{ display: "inline-block", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: C.sky, background: C.skyDim, border: `1px solid rgba(14,165,233,0.2)`, borderRadius: 20, padding: "3px 10px", marginBottom: 8 }}>
              Billing &amp; Plans
            </span>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, fontFamily: "'Syne', sans-serif", color: C.textPri, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
              Manage your subscription
            </h2>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={handleViewInvoices} className="bl-btn-ghost"
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: C.surface, border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: 12, fontWeight: 600, color: C.textSec, cursor: "pointer", fontFamily: "inherit" }}>
              <FileText size={14} /> View Invoices
            </button>
            <button onClick={handleRefreshLicense} disabled={licenseLoading} className="bl-btn-primary"
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: C.navy, border: "none", borderRadius: 10, fontSize: 12, fontWeight: 600, color: "#fff", cursor: licenseLoading ? "not-allowed" : "pointer", opacity: licenseLoading ? 0.6 : 1, fontFamily: "inherit" }}>
              <RefreshCw size={14} style={{ animation: licenseLoading ? "spin 0.8s linear infinite" : "none" }} />
              Refresh
            </button>
          </div>
        </div>

        {/* ── Active plan banner ── */}
        {license && license.licenseTypeId ? (
          <div className="bl-animate" style={{ animationDelay: "0.06s" }}>
            <div style={{ background: "linear-gradient(135deg, #0a1628 0%, #132040 100%)", borderRadius: 20, padding: "22px 24px", marginBottom: 16, position: "relative", overflow: "hidden" }}>
              {/* glow */}
              <div style={{ position: "absolute", top: -40, right: -40, width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(14,165,233,0.18) 0%, transparent 70%)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", bottom: -30, left: 80, width: 140, height: 140, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.14) 0%, transparent 70%)", pointerEvents: "none" }} />

              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 14 }}>
                <div style={{ width: 22, height: 22, borderRadius: 6, background: "rgba(14,165,233,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Crown size={12} color={C.sky} />
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: C.sky, letterSpacing: "0.06em", textTransform: "uppercase" }}>Active Subscription</span>
              </div>

              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <p style={{ margin: "0 0 4px", fontSize: 12, color: "rgba(255,255,255,0.5)", fontWeight: 500 }}>Current Plan</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 28, fontWeight: 800, color: "#fff", fontFamily: "'Syne', sans-serif", letterSpacing: "-0.02em" }}>
                      {license.licenseTypeId.name}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 20, background: C.greenDim, color: C.green, border: "1px solid rgba(16,185,129,0.3)" }}>
                      Active
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>{formatBillingPeriod(license.licenseTypeId.price?.billingPeriod)} billing</span>
                    <span style={{ width: 3, height: 3, borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "inline-block" }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: C.sky }}>{getCurrentPlanPriceDisplay()}</span>
                    <span style={{ width: 3, height: 3, borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "inline-block" }} />
                    <span style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>{getCurrentUserLimit()} user{getCurrentUserLimit() > 1 ? "s" : ""}</span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  {/* Renewal date chip */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12, padding: "8px 14px" }}>
                    <Calendar size={14} color={C.sky} />
                    <div>
                      <p style={{ margin: 0, fontSize: 10, color: "rgba(255,255,255,0.45)" }}>Renewal</p>
                      <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#fff", whiteSpace: "nowrap" }}>
                        {license.endDate
                          ? new Date(license.endDate).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })
                          : "No end date"}
                      </p>
                    </div>
                  </div>
                  <button className="bl-btn-primary"
                    style={{ padding: "9px 18px", background: C.sky, border: "none", borderRadius: 12, fontSize: 12, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit", boxShadow: "0 4px 14px rgba(14,165,233,0.35)" }}
                    onClick={() => {
                      const matched = licenses.find((l) => l.licenseType._id === license.licenseTypeId._id);
                      openUpgradeModal({ id: matched?._id ?? "", name: license.licenseTypeId.name, pricePerUser: license.licenseTypeId.price?.amount || 0, userLimit: getCurrentUserLimit() });
                    }}>
                    Manage Plan
                  </button>
                </div>
              </div>
            </div>

            {/* ── Included features ── */}
            <div style={{ ...card, padding: "18px 20px", marginBottom: 28, animationDelay: "0.1s" }} className="bl-animate">
              <p style={{ margin: "0 0 14px", fontSize: 13, fontWeight: 700, color: C.textPri, fontFamily: "'Syne', sans-serif" }}>Included Features</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: C.surface2, borderRadius: 9, border: `1px solid ${C.border}` }}>
                  <div style={{ width: 18, height: 18, borderRadius: "50%", background: C.skyDim, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Check size={10} color={C.sky} strokeWidth={2.5} />
                  </div>
                  <span style={{ fontSize: 12, color: C.textSec }}>{maxUsers} user{maxUsers > 1 ? "s" : ""} included</span>
                </div>
                {Object.entries(license.licenseTypeId.features)
                  .filter(([slug]) => slug !== "user-limit")
                  .map(([slug, value]) => (
                    <div key={slug} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: C.surface2, borderRadius: 9, border: `1px solid ${C.border}` }}>
                      <div style={{ width: 18, height: 18, borderRadius: "50%", background: C.skyDim, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <Check size={10} color={C.sky} strokeWidth={2.5} />
                      </div>
                      <span style={{ fontSize: 12, color: C.textSec }}>
                        {typeof value === "boolean" ? slug.replace(/-/g, " ") : `${slug.replace(/-/g, " ")}: ${value}`}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        ) : (
          /* ── No subscription state ── */
          <div className="bl-animate" style={{ textAlign: "center", padding: "40px 20px", background: C.surface, borderRadius: 20, border: `1.5px dashed ${C.border}`, marginBottom: 28 }}>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: C.skyDim, border: `1px solid rgba(14,165,233,0.2)`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
              <CreditCard size={22} color={C.sky} />
            </div>
            <h3 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 800, fontFamily: "'Syne', sans-serif", color: C.textPri }}>No Active Subscription</h3>
            <p style={{ margin: "0 0 18px", fontSize: 13, color: C.textMuted, maxWidth: 340, marginLeft: "auto", marginRight: "auto" }}>
              You don't have an active subscription yet. Choose a plan below to get started.
            </p>
            {plans.length > 0 && (
              <button className="bl-btn-primary"
                style={{ padding: "9px 22px", background: C.navy, border: "none", borderRadius: 11, fontSize: 13, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit" }}
                onClick={() => openUpgradeModal({ id: plans[0].id, name: plans[0].name, pricePerUser: plans[0].pricePerUser, userLimit: plans[0].userLimit })}>
                Get Started with a Plan
              </button>
            )}
          </div>
        )}

        {/* ── Available Plans ── */}
        <div className="bl-animate" style={{ animationDelay: "0.12s", marginTop: 40 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div>
              <p style={{ margin: "0 0 3px", fontSize: 10, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: C.sky }}>Pricing</p>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, fontFamily: "'Syne', sans-serif", color: C.textPri, letterSpacing: "-0.02em" }}>Available Plans</h3>
            </div>
          </div>

          {plans.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 14 }}>
              {plans.map((plan, idx) => {
                const isFree       = plan.pricePerUser === 0;
                const isEnterprise = plan.name.toLowerCase().includes("enterprise");
                const current      = isCurrentPlan(plan.name);
                const isHot        = plan.highlighted && !license?.licenseTypeId;

                return (
                  <div key={plan.id} className="bl-plan-hover"
                    style={{
                      background: C.surface,
                      borderRadius: 18,
                      border: current ? `2px solid ${C.sky}` : isHot ? `2px solid ${C.indigo}` : `1.5px solid ${C.border}`,
                      padding: "20px 18px",
                      position: "relative",
                      boxShadow: current || isHot ? "0 8px 28px rgba(10,22,40,0.18)" : "0 1px 4px rgba(10,22,40,0.05)",
                    }}>

                    {/* Badge */}
                    {(current || isHot) && (
                      <div style={{ position: "absolute", top: -11, left: "50%", transform: "translateX(-50%)", display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px", borderRadius: 20, fontSize: 10, fontWeight: 700, whiteSpace: "nowrap",
                        background: current ? C.sky : C.indigo, color: "#fff" }}>
                        {current ? <><Crown size={10} /> Current Plan</> : <><Sparkles size={10} /> Most Popular</>}
                      </div>
                    )}

                    <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 700, fontFamily: "'Syne', sans-serif", color: C.textPri }}>
                      {plan.name}
                    </p>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 4 }}>
                      <span style={{ fontSize: 26, fontWeight: 800, fontFamily: "'Syne', sans-serif", color: C.textPri }}>
                        {plan.priceText}
                      </span>
                      {!isFree && <span style={{ fontSize: 11, color: C.textMuted }}>/user/{plan.period}</span>}
                    </div>
                    <p style={{ margin: "0 0 14px", fontSize: 11, color: C.textMuted }}>
                      Includes {plan.userLimit} user{plan.userLimit > 1 ? "s" : ""}
                    </p>

                    {/* CTA */}
                    {current ? (
                      !isFree && !isEnterprise && (
                        <button className="bl-btn-primary"
                          style={{ width: "100%", padding: "8px 0", background: C.sky, border: "none", borderRadius: 10, fontSize: 12, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit", marginBottom: 14 }}
                          onClick={() => openUpgradeModal({ id: plan.id, name: plan.name, pricePerUser: plan.pricePerUser, userLimit: plan.userLimit })}>
                          Renew Plan
                        </button>
                      )
                    ) : isEnterprise ? (
                      <button className="bl-btn-ghost"
                        style={{ width: "100%", padding: "8px 0", background: C.surface2, border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: 12, fontWeight: 600, color: C.textSec, cursor: "pointer", fontFamily: "inherit", marginBottom: 14 }}
                        onClick={() => setAlert({ message: "Please contact our sales team for Enterprise plan access.", type: "info" })}>
                        Contact Sales
                      </button>
                    ) : (
                      <button className="bl-btn-primary"
                        style={{ width: "100%", padding: "8px 0", background: isFree ? C.surface2 : C.sky, border: isFree ? `1.5px solid ${C.border}` : "none", borderRadius: 10, fontSize: 12, fontWeight: 700, color: isFree ? C.textSec : "#fff", cursor: "pointer", fontFamily: "inherit", marginBottom: 14, boxShadow: !isFree ? "0 3px 12px rgba(14,165,233,0.3)" : "none" }}
                        onClick={() => openUpgradeModal({ id: plan.id, name: plan.name, pricePerUser: plan.pricePerUser, userLimit: plan.userLimit })}>
                        {isFree ? "Get Started Free" : "Upgrade Now"}
                      </button>
                    )}

                    {/* Features */}
                    {plan.features.length > 0 && (
                      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 12, display: "flex", flexDirection: "column", gap: 7 }}>
                        {plan.features.map((feature, i) => (
                          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
                            <div style={{ width: 16, height: 16, borderRadius: "50%", background: C.skyDim, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                              <Check size={9} color={C.sky} strokeWidth={2.5} />
                            </div>
                            <span style={{ fontSize: 11.5, color: C.textSec, lineHeight: 1.45 }}>{feature}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "32px 16px", color: C.textMuted, fontSize: 13 }}>
              No plans available at the moment.
            </div>
          )}
        </div>
      </div>

      {/* ── Upgrade Modal ── */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        selectedPlan={selectedPlan}
        userEmail={user?.email ?? ""}
        userName={user?.name ?? user?.email ?? ""}
        lmsUserId={lmsUserId}
        setLmsUserId={setLmsUserId}
        billingCycle={license?.licenseTypeId?.price?.billingPeriod ?? "monthly"}
        isCurrentPlan={isCurrentPlan}
        onSuccess={async () => { await refreshLicense(true); }}
      />

      {alert && (
        <div style={{ position: "fixed", top: "1.25rem", right: "1.25rem", zIndex: 100000 }}>
          <AlertPopup message={alert.message} type={alert.type} duration={3000} onClose={() => setAlert(null)} />
        </div>
      )}
    </div>
  );
}