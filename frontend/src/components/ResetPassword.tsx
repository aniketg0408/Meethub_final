import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { BACKEND_BASE_URL } from "../api/backendBaseUrl";

// ── LMS password update ───────────────────────────────────────────────────────
// Uses the MeetHub backend so password hashing and LMS sync happen server-side.
async function resetPasswordFromLink(email: string, newPassword: string): Promise<void> {
  const res = await fetch(`${BACKEND_BASE_URL}/password-reset/link-reset`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      new_password: newPassword,
      account_type: "auto",
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.detail || data?.message || "Failed to reset password.");
  }
}

// ── Token helpers (localStorage) ─────────────────────────────────────────────
function validateToken(token: string): { valid: boolean; email: string } {
  try {
    const raw = localStorage.getItem(`reset_token_${token}`);
    if (!raw) return { valid: false, email: "" };
    const { email, expiry } = JSON.parse(raw);
    if (Date.now() > expiry) {
      localStorage.removeItem(`reset_token_${token}`);
      return { valid: false, email: "" };
    }
    return { valid: true, email };
  } catch {
    return { valid: false, email: "" };
  }
}

function consumeToken(token: string) {
  localStorage.removeItem(`reset_token_${token}`);
}

function getStrengthScore(pw: string) {
  return [pw.length >= 8, /[A-Z]/.test(pw), /[a-z]/.test(pw), /[0-9]/.test(pw)].filter(Boolean).length;
}

const goToLogin = (navigate: ReturnType<typeof useNavigate>) => {
  navigate("/", { state: { openLogin: true } });
};

export function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [tokenState, setTokenState]   = useState<"checking" | "valid" | "invalid">("checking");
  const [email, setEmail]             = useState("");
  const [password, setPassword]       = useState("");
  const [confirm, setConfirm]         = useState("");
  const [showPw, setShowPw]           = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading]         = useState(false);
  const [done, setDone]               = useState(false);

  useEffect(() => {
    if (!token) { setTokenState("invalid"); return; }
    const { valid, email: tokenEmail } = validateToken(token);
    if (valid) { setEmail(tokenEmail); setTokenState("valid"); }
    else { setTokenState("invalid"); }
  }, [token]);

  const strengthScore  = getStrengthScore(password);
  const strengthLabel  = ["", "Weak", "Fair", "Good", "Strong"][strengthScore];
  const strengthColor  = strengthScore <= 1 ? "#f87171" : strengthScore === 2 ? "#fb923c" : strengthScore === 3 ? "#facc15" : "#4ade80";
  const passwordsMatch = confirm.length > 0 && password === confirm;
  const canSubmit      = password.length >= 8 && strengthScore === 4 && passwordsMatch && !loading;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);

    try {
      await resetPasswordFromLink(email, password);
      consumeToken(token);
      setDone(true);
      toast.success("Password reset successfully!");
    } catch (err: any) {
      console.error("ResetPassword error:", err);
      const msg = err?.response?.data?.message || err?.message || "Failed to reset password.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        .rp-page { font-family: 'Inter', sans-serif; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 2rem 1.25rem; position: relative; overflow: hidden; background: #f0f4ff; }
        .rp-bg { position: absolute; inset: 0; pointer-events: none; z-index: 0; background: radial-gradient(ellipse 75% 55% at 80% 0%, rgba(26,86,219,0.13) 0%, transparent 60%), radial-gradient(ellipse 55% 45% at 0% 90%, rgba(56,189,248,0.14) 0%, transparent 60%), radial-gradient(ellipse 45% 40% at 50% 110%, rgba(99,102,241,0.1) 0%, transparent 55%), linear-gradient(165deg, #e8f0fe 0%, #eff6ff 50%, #f0f9ff 100%); }
        .rp-grid { position: absolute; inset: 0; pointer-events: none; z-index: 0; background-image: radial-gradient(circle, rgba(26,86,219,0.07) 1px, transparent 1px); background-size: 28px 28px; mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 30%, transparent 100%); }
        .rp-blob { position: absolute; border-radius: 50%; filter: blur(60px); pointer-events: none; z-index: 0; }
        .rp-blob-1 { width: 380px; height: 380px; top: -120px; right: -100px; background: rgba(26,86,219,0.09); }
        .rp-blob-2 { width: 300px; height: 300px; bottom: -100px; left: -80px; background: rgba(56,189,248,0.10); }
        .rp-back { position: absolute; top: 1.5rem; left: 1.5rem; z-index: 10; display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px 7px 10px; background: rgba(255,255,255,0.8); border: 1px solid rgba(203,213,225,0.9); border-radius: 10px; font-family: 'Inter', sans-serif; font-size: 12px; font-weight: 600; color: #475569; cursor: pointer; backdrop-filter: blur(12px); transition: all 0.18s; }
        .rp-back:hover { color: #1A56DB; background: rgba(255,255,255,0.96); border-color: rgba(26,86,219,0.25); transform: translateX(-2px); box-shadow: 0 2px 10px rgba(0,0,0,0.06); }
        .rp-wrap { position: relative; z-index: 1; width: 100%; max-width: 400px; display: flex; flex-direction: column; }
        .rp-heading { margin-bottom: 1.75rem; }
        .rp-heading h1 { font-size: 2.2rem; font-weight: 800; color: #0c1a3a; letter-spacing: -0.045em; line-height: 1.12; margin-bottom: 0.6rem; }
        .rp-heading h1 em { font-style: normal; background: linear-gradient(125deg, #38bdf8 0%, #1A56DB 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .rp-heading p { font-size: 13.5px; color: #64748b; line-height: 1.7; font-weight: 400; max-width: 300px; }
        .rp-card { background: rgba(255,255,255,0.82); border: 1px solid rgba(226,232,240,0.9); border-radius: 20px; padding: 1.6rem 1.5rem; backdrop-filter: blur(20px); box-shadow: 0 1px 2px rgba(0,0,0,0.02), 0 8px 32px rgba(26,86,219,0.08), 0 24px 64px rgba(26,86,219,0.05), inset 0 1px 0 rgba(255,255,255,1); }
        .rp-email-chip { display: inline-flex; align-items: center; gap: 6px; background: rgba(26,86,219,0.07); border: 1px solid rgba(26,86,219,0.15); border-radius: 8px; padding: 6px 10px; font-size: 11.5px; color: #1A56DB; font-weight: 600; margin-bottom: 1.1rem; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .rp-field { margin-bottom: 1rem; }
        .rp-label { display: block; font-size: 10.5px; font-weight: 700; color: #334155; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 6px; }
        .rp-input-wrap { position: relative; }
        .rp-input-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; width: 15px; height: 15px; transition: color 0.2s; }
        .rp-input-wrap:focus-within .rp-input-icon { color: #1A56DB; }
        .rp-input { width: 100%; padding: 11px 38px 11px 38px; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 11px; font-family: 'Inter', sans-serif; font-size: 13px; color: #0f172a; outline: none; transition: all 0.2s; }
        .rp-input::placeholder { color: #94a3b8; }
        .rp-input:focus { border-color: #1A56DB; background: #fff; box-shadow: 0 0 0 3px rgba(26,86,219,0.08); }
        .rp-eye { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; color: #94a3b8; padding: 4px; display: flex; align-items: center; transition: color 0.15s; }
        .rp-eye:hover { color: #1A56DB; }
        .rp-strength-bars { display: flex; gap: 4px; }
        .rp-strength-bar { flex: 1; height: 4px; border-radius: 2px; transition: background 0.3s; }
        .rp-checks { display: flex; flex-wrap: wrap; gap: 5px; }
        .rp-check { font-size: 10.5px; font-weight: 600; padding: 3px 8px; border-radius: 6px; transition: all 0.2s; }
        .rp-match { font-size: 11px; font-weight: 600; margin-top: 5px; }
        .rp-btn { width: 100%; padding: 12px 20px; background: linear-gradient(135deg, #38bdf8 0%, #1A56DB 100%); border: none; border-radius: 11px; cursor: pointer; font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 700; color: #fff; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s; box-shadow: 0 4px 16px rgba(26,86,219,0.3); margin-top: 0.25rem; }
        .rp-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(26,86,219,0.38); }
        .rp-btn:active:not(:disabled) { transform: translateY(0); }
        .rp-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .rp-spin { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: rp-spin 0.55s linear infinite; flex-shrink: 0; }
        @keyframes rp-spin { to { transform: rotate(360deg); } }
        .rp-divider { display: flex; align-items: center; gap: 10px; margin: 1.25rem 0 1rem; }
        .rp-div-line { flex: 1; height: 1px; background: #f1f5f9; }
        .rp-div-dot { width: 3px; height: 3px; border-radius: 50%; background: #cbd5e1; }
        .rp-footer { text-align: center; font-size: 12.5px; color: #94a3b8; font-weight: 500; }
        .rp-footer-btn { background: none; border: none; font-family: 'Inter', sans-serif; font-size: 12.5px; font-weight: 700; color: #1A56DB; cursor: pointer; padding: 0; transition: color 0.15s; }
        .rp-footer-btn:hover { color: #1e40af; text-decoration: underline; }
        .rp-icon-box { width: 52px; height: 52px; border-radius: 16px; background: linear-gradient(135deg, #38bdf8, #1A56DB); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; box-shadow: 0 8px 24px rgba(26,86,219,0.28); }
        .rp-icon-box-err { width: 52px; height: 52px; border-radius: 16px; background: linear-gradient(135deg, #f87171, #ef4444); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; box-shadow: 0 8px 24px rgba(239,68,68,0.25); }
        .rp-success-title { font-size: 1.1rem; font-weight: 800; color: #0c1a3a; letter-spacing: -0.025em; margin-bottom: 0.35rem; }
        .rp-success-body { font-size: 12.5px; color: #64748b; line-height: 1.65; margin-bottom: 1.1rem; }
      `}</style>

      <div className="rp-page">
        <div className="rp-bg" />
        <div className="rp-grid" />
        <div className="rp-blob rp-blob-1" />
        <div className="rp-blob rp-blob-2" />

        <motion.button className="rp-back" onClick={() => goToLogin(navigate)} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: 0.05 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 5l-7 7 7 7" /></svg> Back to login
        </motion.button>

        <div className="rp-wrap">
          <motion.div className="rp-heading" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.38, delay: 0.1 }}>
            <h1>Reset your <em>password</em></h1>
            <p>Choose a strong new password for your MeetHub account.</p>
          </motion.div>

          <motion.div className="rp-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.18 }}>
            <AnimatePresence mode="wait">

              {tokenState === "checking" && (
                <motion.div key="checking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <div style={{ textAlign: "center", padding: "1.5rem 0", color: "#64748b", fontSize: 13 }}>
                    <div className="rp-spin" style={{ margin: "0 auto 0.75rem" }} /> Verifying your reset link…
                  </div>
                </motion.div>
              )}

              {tokenState === "invalid" && (
                <motion.div key="invalid" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                  <div className="rp-icon-box-err">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  </div>
                  <div className="rp-success-title">Link expired or invalid</div>
                  <p className="rp-success-body">This reset link is no longer valid. It may have expired (links are valid for 1 hour) or already been used.</p>
                  <button className="rp-btn" type="button" onClick={() => navigate("/forgot-password")}>
                    Request a new link <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </button>
                  <div className="rp-divider"><div className="rp-div-line" /><div className="rp-div-dot" /><div className="rp-div-line" /></div>
                  <div className="rp-footer"><button className="rp-footer-btn" type="button" onClick={() => goToLogin(navigate)}>← Back to sign in</button></div>
                </motion.div>
              )}

              {tokenState === "valid" && !done && (
                <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <div className="rp-email-chip">Resetting password for <strong>{email}</strong></div>
                  <form onSubmit={handleSubmit}>
                    <div className="rp-field">
                      <label className="rp-label" htmlFor="rp-pw">New Password</label>
                      <div className="rp-input-wrap">
                        <span className="rp-input-icon"><Lock size={14} /></span>
                        <input id="rp-pw" className="rp-input" type={showPw ? "text" : "password"} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="new-password" />
                        <button type="button" className="rp-eye" onClick={() => setShowPw(v => !v)}>{showPw ? <EyeOff size={13} /> : <Eye size={13} />}</button>
                      </div>
                      {password.length > 0 && (
                        <div style={{ marginTop: 8 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                            <div className="rp-strength-bars" style={{ flex: 1 }}>{[1,2,3,4].map(i => <div key={i} className="rp-strength-bar" style={{ background: i <= strengthScore ? strengthColor : "#dbeafe" }} />)}</div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: strengthColor, minWidth: 36 }}>{strengthLabel}</span>
                          </div>
                          <div className="rp-checks">
                            {[{ label: "8+ chars", ok: password.length >= 8 }, { label: "Uppercase", ok: /[A-Z]/.test(password) }, { label: "Lowercase", ok: /[a-z]/.test(password) }, { label: "Number", ok: /[0-9]/.test(password) }].map(c => (
                              <span key={c.label} className="rp-check" style={{ border: `1px solid ${c.ok ? "rgba(26,86,219,0.35)" : "#dbeafe"}`, background: c.ok ? "rgba(26,86,219,0.08)" : "transparent", color: c.ok ? "#1A56DB" : "#94a3b8" }}>{c.ok ? "✓ " : ""}{c.label}</span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="rp-field">
                      <label className="rp-label" htmlFor="rp-confirm">Confirm Password</label>
                      <div className="rp-input-wrap">
                        <span className="rp-input-icon"><Lock size={14} /></span>
                        <input id="rp-confirm" className="rp-input" type={showConfirm ? "text" : "password"} placeholder="Repeat password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password"
                          style={{ borderColor: confirm.length === 0 ? "#e2e8f0" : passwordsMatch ? "#86efac" : "#fca5a5", boxShadow: confirm.length > 0 ? `0 0 0 3px ${passwordsMatch ? "rgba(134,239,172,0.2)" : "rgba(252,165,165,0.2)"}` : "none" }}
                        />
                        <button type="button" className="rp-eye" onClick={() => setShowConfirm(v => !v)}>{showConfirm ? <EyeOff size={13} /> : <Eye size={13} />}</button>
                      </div>
                      {confirm.length > 0 && <p className="rp-match" style={{ color: passwordsMatch ? "#16a34a" : "#dc2626" }}>{passwordsMatch ? "✓ Passwords match" : "✗ Passwords do not match"}</p>}
                    </div>
                    <button className="rp-btn" type="submit" disabled={!canSubmit}>
                      {loading
                        ? <><div className="rp-spin" />Updating password…</>
                        : <>Set new password <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg></>
                      }
                    </button>
                  </form>
                  <div className="rp-divider"><div className="rp-div-line" /><div className="rp-div-dot" /><div className="rp-div-line" /></div>
                  <div className="rp-footer"><button className="rp-footer-btn" type="button" onClick={() => goToLogin(navigate)}>← Back to sign in</button></div>
                </motion.div>
              )}

              {done && (
                <motion.div key="success" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                  <div className="rp-icon-box"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div>
                  <div className="rp-success-title">Password updated!</div>
                  <p className="rp-success-body">Your password has been reset successfully. You can now sign in with your new password.</p>
                  <button className="rp-btn" type="button" onClick={() => goToLogin(navigate)}>
                    Sign in now <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </button>
                </motion.div>
              )}

            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </>
  );
}
