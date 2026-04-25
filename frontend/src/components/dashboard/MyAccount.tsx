import { Mail, Shield, User, LogOut, RefreshCw, Key, Trash2, CreditCard, Calendar, Clock, Fingerprint, ChevronRight } from "lucide-react";
import { useContext, useState } from "react";
import { AuthContext } from "../../src/context/AuthContext";
import { PasswordResetModal } from "../PasswordResetModal";

interface MyAccountProps {
  userEmail: string;
  onLogout: () => void;
}

export function MyAccount({ userEmail, onLogout }: MyAccountProps) {
  const { user, license, licenseLoading, refreshLicense } = useContext(AuthContext);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefreshLicense = async () => {
    setRefreshing(true);
    await refreshLicense(true);
    setTimeout(() => setRefreshing(false), 800);
  };

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : userEmail.charAt(0).toUpperCase();

  // ── Shared button tokens — one source of truth for every button on this page
  const btnBase = "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap";

  const btnPrimary = `${btnBase} bg-blue-600 text-white hover:bg-blue-700`;
  const btnGhost   = `${btnBase} bg-green-100 text-green-700 hover:bg-green-200`;


  return (
    <>
      <style>{`
        @keyframes mya-spin {
          to { transform: rotate(360deg); }
        }
        .mya-card {
          background: #fff;
          border-radius: 16px;
          padding: 18px 20px;
          box-shadow: 0 1px 4px rgba(10,22,40,0.05);
        }
        .mya-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .mya-info-row {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          flex: 1;
        }
        .mya-profile-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        .mya-subscription-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        @media (max-width: 640px) {
          .mya-card {
            padding: 16px 14px;
            border-radius: 14px;
          }
          .mya-row {
            flex-direction: column;
            align-items: stretch;
          }
          .mya-info-row {
            width: 100%;
          }
          .mya-profile-grid,
          .mya-subscription-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }
          .mya-action-btn {
            width: 100%;
            justify-content: center;
          }
          .mya-header-copy {
            margin-bottom: 12px !important;
          }
        }
      `}</style>
      {/* ── Page Header ── */}
      <div className="mya-header-copy mb-5 max-w-3xl mx-auto">
        <span style={{ display: "inline-block", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#0ea5e9", background: "rgba(14,165,233,0.10)", border: "1px solid rgba(14,165,233,0.2)", borderRadius: 20, padding: "3px 10px", marginBottom: 8 }}>My Account</span>
        <h1 style={{ margin: "0 0 3px", fontSize: 22, fontWeight: 800, fontFamily: "'Syne', sans-serif", letterSpacing: "-0.02em", color: "#0a1628" }}>Account Settings</h1>
        <p style={{ margin: "0 0 16px", fontSize: 12.5, color: "#8c98aa" }}>Manage your profile, subscription and security settings</p>
      </div>

      <div className="space-y-4 max-w-3xl mx-auto">

        {/* ── Profile Card ── */}
        <div className="mya-card" style={{ border: "1px solid #e4e9f0" }}>
          <div className="mya-info-row" style={{ gap: 14, marginBottom: 16 }}>
            <div style={{ height: 52, width: 52, borderRadius: 14, background: "linear-gradient(135deg, #0ea5e9, #6366f1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 18, fontWeight: 800, flexShrink: 0, fontFamily: "'Syne', sans-serif" }}>
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ margin: "0 0 3px", fontSize: 15, fontWeight: 700, color: "#0a1628", fontFamily: "'Syne', sans-serif" }}>{user?.name ?? "Your Account"}</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                <Mail size={12} color="#8c98aa" />
                <p style={{ margin: 0, fontSize: 12, color: "#8c98aa", wordBreak: "break-all" }}>{userEmail}</p>
              </div>
            </div>
          </div>

          <div style={{ height: 1, background: "#f0f4fa", marginBottom: 14 }} />

          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{ height: 26, width: 26, borderRadius: 7, background: "rgba(14,165,233,0.10)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <User size={13} color="#0ea5e9" />
            </div>
            <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#0a1628" }}>Profile Information</h3>
          </div>

          <div className="mya-profile-grid">
            <div>
              <p style={{ margin: "0 0 4px", fontSize: 10, fontWeight: 700, color: "#8c98aa", textTransform: "uppercase", letterSpacing: "0.07em" }}>Full Name</p>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#0a1628" }}>{user?.name ?? "—"}</p>
            </div>
            <div>
              <p style={{ margin: "0 0 4px", fontSize: 10, fontWeight: 700, color: "#8c98aa", textTransform: "uppercase", letterSpacing: "0.07em" }}>Email Address</p>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#0a1628", wordBreak: "break-all" }}>{userEmail}</p>
            </div>
          </div>
        </div>

        {/* ── Subscription Card ── */}
        <div className="mya-card" style={{ border: "1px solid #e4e9f0" }}>
          <div className="mya-row" style={{ marginBottom: 14 }}>
            <div className="mya-info-row" style={{ gap: 8 }}>
              <div style={{ height: 26, width: 26, borderRadius: 7, background: "rgba(16,185,129,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Shield size={13} color="#10b981" />
              </div>
              <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#0a1628" }}>Subscription & Billing</h3>
            </div>

            {/* Refresh — ghost, same height as all action buttons */}
            <button
              onClick={handleRefreshLicense}
              disabled={licenseLoading || refreshing}
              className="mya-action-btn"
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", background: "#0a1628", border: "none", borderRadius: 9, fontSize: 12, fontWeight: 600, color: "#fff", cursor: licenseLoading || refreshing ? "not-allowed" : "pointer", opacity: licenseLoading || refreshing ? 0.6 : 1, fontFamily: "inherit" }}
            >
              <RefreshCw size={13} style={{ animation: licenseLoading || refreshing ? "mya-spin 0.8s linear infinite" : "none" }} />
              Refresh
            </button>
          </div>

          {licenseLoading ? (
            <div className="space-y-3">
              {[45, 70, 55].map(w => (
                <div key={w} className="h-4 bg-neutral-100 rounded animate-pulse" style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : license ? (
            <div>
              <div className="flex items-start justify-between flex-wrap gap-4 mb-5">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0a1628", fontFamily: "'Syne', sans-serif" }}>{license.licenseTypeId.name}</p>
                    <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 20, background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.25)" }}>Active</span>
                  </div>
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "#8c98aa" }}>
                    ₹{license.licenseTypeId.price.amount}
                    <span style={{ margin: "0 4px", color: "#d1d5db" }}>/</span>
                    {license.licenseTypeId.price.billingPeriod}
                  </p>
                </div>
                {license.paymentStatus && (
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "3px 9px", borderRadius: 20, background: license.paymentStatus === "paid" ? "rgba(14,165,233,0.10)" : "rgba(245,158,11,0.12)", color: license.paymentStatus === "paid" ? "#0ea5e9" : "#f59e0b" }}>
                    {license.paymentStatus === "paid" ? "Paid" : "Pending"}
                  </span>
                )}
              </div>

              <div className="mya-subscription-grid">
                {license.startDate && (
                  <div style={{ background: "#f6f8fb", borderRadius: 10, padding: "10px 14px", border: "1px solid #e4e9f0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                      <Calendar size={12} color="#8c98aa" />
                      <p style={{ margin: 0, fontSize: 10, fontWeight: 600, color: "#8c98aa" }}>Started</p>
                    </div>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#0a1628" }}>
                      {new Date(license.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                )}
                <div style={{ background: "#f6f8fb", borderRadius: 10, padding: "10px 14px", border: "1px solid #e4e9f0" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4 }}>
                    <Clock size={12} color="#8c98aa" />
                    <p style={{ margin: 0, fontSize: 10, fontWeight: 600, color: "#8c98aa" }}>Renews</p>
                  </div>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#0a1628" }}>
                    {new Date(license.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "24px 16px" }}>
              <div style={{ height: 44, width: 44, borderRadius: 12, background: "#f6f8fb", border: "1px solid #e4e9f0", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
                <CreditCard size={20} color="#d1d5db" />
              </div>
              <p style={{ margin: "0 0 3px", fontSize: 13, fontWeight: 600, color: "#4b5a6e" }}>No active subscription</p>
              <p style={{ margin: 0, fontSize: 11, color: "#8c98aa" }}>Upgrade to unlock all features</p>
            </div>
          )}
        </div>

        {/* ── Security Card ── */}
        <div className="mya-card" style={{ border: "1px solid #e4e9f0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{ height: 26, width: 26, borderRadius: 7, background: "rgba(14,165,233,0.10)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Key size={13} color="#0ea5e9" />
            </div>
            <h3 style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#0a1628" }}>Security</h3>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {/* Password row */}
            <div className="mya-row" style={{ padding: "10px 14px", background: "#f6f8fb", borderRadius: 11, border: "1px solid #e4e9f0" }}>
              <div className="mya-info-row">
                <div style={{ height: 32, width: 32, borderRadius: 8, background: "rgba(14,165,233,0.08)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Key size={13} color="#0ea5e9" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: "0 0 2px", fontSize: 12.5, fontWeight: 600, color: "#0a1628" }}>Password</p>
                  <p style={{ margin: 0, fontSize: 11, color: "#8c98aa" }}>Last changed 30 days ago</p>
                </div>
              </div>
              <button onClick={() => setShowPasswordReset(true)}
                className="mya-action-btn"
                style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 12px", background: "#0a1628", border: "none", borderRadius: 9, fontSize: 12, fontWeight: 600, color: "#fff", cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                Change <ChevronRight size={13} />
              </button>
            </div>

            {/* 2FA row */}
            <div className="mya-row" style={{ padding: "10px 14px", background: "#f6f8fb", borderRadius: 11, border: "1px solid #e4e9f0" }}>
              <div className="mya-info-row">
                <div style={{ height: 32, width: 32, borderRadius: 8, background: "rgba(16,185,129,0.10)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Fingerprint size={13} color="#10b981" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: "0 0 2px", fontSize: 12.5, fontWeight: 600, color: "#0a1628" }}>Two-Factor Authentication</p>
                  <p style={{ margin: 0, fontSize: 11, color: "#8c98aa" }}>Add an extra layer of security</p>
                </div>
              </div>
              <button
                className={`mya-action-btn ${btnGhost}`}
                style={{ padding: "6px 12px", fontSize: 12, borderRadius: 9, whiteSpace: "nowrap" }}
              >
                Enable
              </button>
            </div>
          </div>
        </div>

        {/* ── Danger Zone ── */}
          <div className="mya-card" style={{ border: "1px solid #fecaca" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={{ height: 26, width: 26, borderRadius: 7, background: "rgba(239,68,68,0.10)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <LogOut size={13} color="#ef4444" />
            </div>
            <div>
              <h3 style={{ margin: "0 0 1px", fontSize: 12, fontWeight: 700, color: "#7f1d1d" }}>Account Actions</h3>
              <p style={{ margin: 0, fontSize: 10, color: "#f87171" }}>Irreversible — proceed carefully</p>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {/* Logout row */}
            <div className="mya-row" style={{ padding: "10px 14px", background: "#fff5f5", borderRadius: 11, border: "1px solid #fee2e2" }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: "0 0 2px", fontSize: 12.5, fontWeight: 600, color: "#0a1628" }}>Sign out everywhere</p>
                <p style={{ margin: 0, fontSize: 11, color: "#8c98aa" }}>Ends all active sessions across devices</p>
              </div>
              {/* Logout — danger, py-2 px-4 */}
              <button
                onClick={onLogout}
                className="mya-action-btn"
                style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 9, fontSize: 12, fontWeight: 600, color: "#dc2626", cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}
                onMouseEnter={e => (e.currentTarget.style.background = '#fee2e2')}
                onMouseLeave={e => (e.currentTarget.style.background = '#fef2f2')}
              >
                <LogOut size={13} />
                Logout
              </button>
            </div>

            <div style={{ height: 1, background: "#fee2e2" }} />

            {/* Delete row */}
            <div className="mya-row" style={{ padding: "10px 14px", background: "#fff5f5", borderRadius: 11, border: "1px solid #fee2e2" }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: "0 0 2px", fontSize: 12.5, fontWeight: 600, color: "#0a1628" }}>Delete Account</p>
                <p style={{ margin: 0, fontSize: 11, color: "#8c98aa" }}>Permanently erases all data — cannot be undone</p>
              </div>
              <button
                className="mya-action-btn"
                style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 12px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 9, fontSize: 12, fontWeight: 600, color: "#dc2626", cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}
                onMouseEnter={e => (e.currentTarget.style.background = '#fee2e2')}
                onMouseLeave={e => (e.currentTarget.style.background = '#fef2f2')}
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>
          </div>
        </div>

      </div>

      <PasswordResetModal
        isOpen={showPasswordReset}
        onClose={() => setShowPasswordReset(false)}
      />
    </>
  );
}
