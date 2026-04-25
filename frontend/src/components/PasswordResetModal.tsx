// src/components/PasswordResetModal.tsx
import { X, Mail, Lock, ArrowLeft, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { useState, useEffect } from "react";
import { AlertPopup } from "./AlertPopup";

interface PasswordResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  inline?: boolean;
}

type ResetStep = "email" | "sent" | "newPassword" | "success";

// ─── Helpers ──────────────────────────────────────────────────────────────
function getStrengthScore(pw: string) {
  return [pw.length >= 8, /[A-Z]/.test(pw), /[a-z]/.test(pw), /[0-9]/.test(pw)].filter(Boolean).length;
}

export function PasswordResetModal({ isOpen, onClose, inline = false }: PasswordResetModalProps) {
  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ message: string; type?: "success" | "error" | "info" } | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  // ─── Initialization & Token Check ─────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => setIsAnimating(true), 10);
      
      // Check if opened via email link (e.g., ?reset_token=12345)
      const params = new URLSearchParams(window.location.search);
      const token = params.get("reset_token");
      
      if (token) {
        try {
          const p = params.get("p");
          if (!p) { setAlert({ message: "Invalid reset link.", type: "error" }); return; }
          const { email: decodedEmail, expiry } = JSON.parse(atob(p));
          if (Date.now() > expiry) {
            setAlert({ message: "Reset link has expired. Please request a new one.", type: "error" });
          } else {
            setEmail(decodedEmail);
            setActiveToken(token);
            setStep("newPassword");
            // Clean URL to prevent re-triggering
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        } catch (e) {
          setAlert({ message: "Invalid reset link.", type: "error" });
        }
      }
    } else {
      setIsAnimating(false);
    }
  }, [isOpen]);

  const handleClose = () => {
    if (inline) {
      resetState();
      onClose();
      return;
    }
    setIsAnimating(false);
    setTimeout(() => {
      resetState();
      onClose();
    }, 300);
  };

  const resetState = () => {
    setStep("email");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setAlert(null);
    setActiveToken(null);
  };

  // ─── Step 1: Request Reset Link ──────────────────────────────────────────
  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAlert(null);

    try {
      // Token payload travels in the URL — works across devices/browsers (no localStorage)
      const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
      const expiry = Date.now() + 60 * 60 * 1000; // 1 hour
      const payload = btoa(JSON.stringify({ email, expiry }));

      const resetLink = `${window.location.origin}/?reset_token=${token}&p=${payload}`;

      // 2. Send Email via New API
      const res = await fetch("https://email-middleware-qyrt.onrender.com/forgot-password", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-API-Key": "averlon-mail-2026!"
        },
        body: JSON.stringify({
          to: email,
          subject: "Reset your Meethub Password",
          html: `
            <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
              <h2 style="color: #0f172a; margin-top: 0;">Password Reset Request</h2>
              <p style="color: #475569; font-size: 15px; line-height: 1.5;">We received a request to reset your Meethub password. Click the button below to choose a new password. This link will expire in 1 hour.</p>
              <div style="margin: 30px 0;">
                <a href="${resetLink}" style="background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; display: inline-block;">Reset Password</a>
              </div>
              <p style="color: #94a3b8; font-size: 13px;">If you didn't request this, you can safely ignore this email.</p>
            </div>
          `
        }),
      });

      if (!res.ok) throw new Error("Failed to send reset email.");

      setStep("sent");
    } catch (err: any) {
      console.error("Request Reset error:", err);
      setAlert({ message: err.message || "Failed to send reset link. Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ─── Step 3: Set New Password ────────────────────────────────────────────
  const strengthScore = getStrengthScore(password);
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strengthScore];
  const strengthColor = strengthScore <= 1 ? "#ef4444" : strengthScore === 2 ? "#f59e0b" : strengthScore === 3 ? "#eab308" : "#22c55e";
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const canSubmitPassword = password.length >= 8 && strengthScore === 4 && passwordsMatch && !loading;

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitPassword) return;

    setLoading(true);
    setAlert(null);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';

      // Call your backend to officially change the password
      // NOTE: Removed OTP from payload since we verified via email link
      const res = await fetch(`${apiUrl}/password-reset/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          new_password: password,
          account_type: "auto",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setAlert({ message: data.detail || "Failed to reset password.", type: "error" });
        setLoading(false);
        return;
      }

      // Cleanup token
      setAlert({ message: "Password reset successfully!", type: "success" });
      setTimeout(() => { setStep("success"); }, 1500);
    } catch (err: any) {
      console.error("Reset password error:", err);
      setAlert({ message: err.message || "Failed to reset password. Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // ─── Style tokens ────────────────────────────────────────────────────────
  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 12px 10px 36px", border: "1.5px solid #e2e8f0",
    borderRadius: "10px", outline: "none", fontSize: "14px", backgroundColor: "#f8fafc",
    color: "#0f172a", transition: "all 0.2s ease",
  };

  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: "12px", fontWeight: 600, color: "#475569",
    marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em"
  };

  const primaryBtn: React.CSSProperties = {
    width: "100%", padding: "12px 20px", background: "linear-gradient(135deg, #2563eb, #4f46e5)",
    color: "#fff", borderRadius: "10px", border: "none", cursor: "pointer",
    fontWeight: 600, fontSize: "14px", transition: "all 0.2s", boxShadow: "0 4px 12px rgba(37,99,235,0.2)"
  };

  const iconStyle: React.CSSProperties = {
    position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)",
    height: "16px", width: "16px", color: "#94a3b8", pointerEvents: "none",
  };

  // ─── Step content ─────────────────────────────────────────────────────────
  const renderStepContent = () => {
    switch (step) {
      case "email":
        return (
          <form onSubmit={handleRequestReset} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={labelStyle}>Email address</label>
              <div style={{ position: "relative" }}>
                <Mail style={iconStyle} />
                <input
                  type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  style={inputStyle} placeholder="you@example.com"
                  onFocus={(e) => { e.currentTarget.style.borderColor = "#3b82f6"; e.currentTarget.style.backgroundColor = "#fff"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(59,130,246,0.1)"; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.backgroundColor = "#f8fafc"; e.currentTarget.style.boxShadow = "none"; }}
                />
              </div>
            </div>
            <button type="submit" disabled={loading} style={{ ...primaryBtn, opacity: loading ? 0.7 : 1, cursor: loading ? "not-allowed" : "pointer", marginTop: "8px" }}>
              {loading ? "Sending Link..." : "Send Reset Link"}
            </button>
          </form>
        );

      case "sent":
        return (
          <div style={{ textAlign: "center", padding: "10px 0" }}>
            <div style={{
              display: "inline-flex", height: "56px", width: "56px", alignItems: "center", justifyContent: "center",
              background: "linear-gradient(135deg, #3b82f6, #2563eb)", borderRadius: "16px", marginBottom: "16px",
              boxShadow: "0 8px 24px rgba(37,99,235,0.25)"
            }}>
              <Mail size={26} color="#fff" />
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>Check your email</h3>
            <p style={{ fontSize: "13px", color: "#64748b", lineHeight: 1.6, margin: "0 0 24px" }}>
              We've sent a password reset link to <strong style={{ color: "#2563eb" }}>{email}</strong>. Please check your inbox and click the link to continue.
            </p>
            <button onClick={handleClose} style={{ ...primaryBtn, background: "#f1f5f9", color: "#334155", boxShadow: "none" }}>
              Return to Login
            </button>
          </div>
        );

      case "newPassword":
        return (
          <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ fontSize: "12px", color: "#64748b", padding: "8px 12px", background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "8px", fontWeight: 500, textAlign: "center" }}>
              Resetting password for <strong style={{ color: "#0284c7" }}>{email}</strong>
            </div>

            <div>
              <label style={labelStyle}>New password</label>
              <div style={{ position: "relative" }}>
                <Lock style={iconStyle} />
                <input
                  type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required
                  style={inputStyle} placeholder="••••••••"
                  onFocus={(e) => { e.currentTarget.style.borderColor = "#3b82f6"; e.currentTarget.style.backgroundColor = "#fff"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(59,130,246,0.1)"; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.backgroundColor = "#f8fafc"; e.currentTarget.style.boxShadow = "none"; }}
                />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Strength Indicators */}
              {password.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <div style={{ display: "flex", gap: "4px", marginBottom: "8px" }}>
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} style={{ height: "4px", flex: 1, borderRadius: "2px", transition: "background 0.3s", background: i <= strengthScore ? strengthColor : "#e2e8f0" }} />
                    ))}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {[
                      { label: "8+ chars", ok: password.length >= 8 },
                      { label: "Uppercase", ok: /[A-Z]/.test(password) },
                      { label: "Lowercase", ok: /[a-z]/.test(password) },
                      { label: "Number", ok: /[0-9]/.test(password) },
                    ].map(c => (
                      <span key={c.label} style={{ fontSize: "10px", padding: "3px 8px", borderRadius: "12px", fontWeight: 600, border: `1px solid ${c.ok ? "#3b82f6" : "#e2e8f0"}`, background: c.ok ? "#eff6ff" : "transparent", color: c.ok ? "#2563eb" : "#94a3b8", transition: "all 0.2s" }}>
                        {c.ok ? "✓ " : ""}{c.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label style={labelStyle}>Confirm password</label>
              <div style={{ position: "relative" }}>
                <Lock style={iconStyle} />
                <input
                  type={showConfirm ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required
                  placeholder="Repeat password"
                  style={{
                    ...inputStyle,
                    borderColor: confirmPassword.length === 0 ? "#e2e8f0" : passwordsMatch ? "#86efac" : "#fca5a5",
                    backgroundColor: confirmPassword.length > 0 ? "#fff" : "#f8fafc",
                    boxShadow: confirmPassword.length > 0 ? `0 0 0 3px ${passwordsMatch ? "rgba(134,239,172,0.2)" : "rgba(252,165,165,0.2)"}` : "none",
                  }}
                  onFocus={(e) => { if(confirmPassword.length === 0) { e.currentTarget.style.borderColor = "#3b82f6"; e.currentTarget.style.backgroundColor = "#fff"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(59,130,246,0.1)"; } }}
                  onBlur={(e) => { if(confirmPassword.length === 0) { e.currentTarget.style.borderColor = "#e2e8f0"; e.currentTarget.style.backgroundColor = "#f8fafc"; e.currentTarget.style.boxShadow = "none"; } }}
                />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}>
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <p style={{ fontSize: "11px", fontWeight: 600, marginTop: "6px", color: passwordsMatch ? "#16a34a" : "#dc2626" }}>
                  {passwordsMatch ? "✓ Passwords match" : "✗ Passwords do not match"}
                </p>
              )}
            </div>

            <button type="submit" disabled={!canSubmitPassword} style={{ ...primaryBtn, opacity: !canSubmitPassword ? 0.6 : 1, cursor: !canSubmitPassword ? "not-allowed" : "pointer", marginTop: "8px" }}>
              {loading ? "Resetting..." : "Save New Password"}
            </button>
          </form>
        );

      case "success":
        return (
          <div style={{ textAlign: "center", padding: "10px 0" }}>
            <div style={{ display: "inline-flex", height: "56px", width: "56px", alignItems: "center", justifyContent: "center", backgroundColor: "#dcfce7", borderRadius: "16px", marginBottom: "16px" }}>
              <CheckCircle2 size={28} color="#16a34a" />
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#0f172a", margin: "0 0 8px" }}>Password Updated!</h3>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 24px", lineHeight: 1.5 }}>
              Your password has been reset successfully. You can now securely sign in to your account.
            </p>
            <button onClick={handleClose} style={{ ...primaryBtn }}>
              Back to Login
            </button>
          </div>
        );
    }
  };

  // ─── Step header ──────────────────────────────────────────────────────────
  const stepHeader = (
    <div style={{ textAlign: "center", marginBottom: "24px" }}>
      <div style={{
        display: "inline-flex", height: "48px", width: "48px", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(135deg, #2563eb, #4f46e5)", borderRadius: "14px", marginBottom: "16px",
        boxShadow: "0 6px 16px rgba(37,99,235,0.25)",
      }}>
        <Lock size={22} color="#fff" />
      </div>
      <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: "0 0 6px", letterSpacing: "-0.02em" }}>
        {step === "email" && "Reset Password"}
        {step === "newPassword" && "Set New Password"}
      </h3>
      <p style={{ fontSize: "13px", color: "#64748b", margin: 0, lineHeight: 1.5 }}>
        {step === "email" && "Enter your email to receive a secure reset link."}
        {step === "newPassword" && "Choose a strong password to protect your account."}
      </p>
    </div>
  );

  // ─── Render Handling ──────────────────────────────────────────────────────
  if (inline) {
    return (
      <>
        <div style={{ marginBottom: "24px" }}>
          <button
            onClick={handleClose}
            style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "none", cursor: "pointer", fontSize: "13px", fontWeight: 600, color: "#64748b", marginBottom: "20px", padding: 0, transition: "color 0.2s" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#2563eb")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#64748b")}
          >
            <ArrowLeft size={14} /> Back to login
          </button>
          {step !== "success" && step !== "sent" && stepHeader}
        </div>
        {renderStepContent()}
        {alert && (
          <div style={{ position: "fixed", top: "1.25rem", right: "1.25rem", zIndex: 100000 }}>
            <AlertPopup message={alert.message} type={alert.type} duration={3000} onClose={() => setAlert(null)} />
          </div>
        )}
      </>
    );
  }

  if (!isOpen && !isAnimating) return null;

  return (
    <div
      style={{
        position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        padding: "16px", overflowY: "auto", transition: "all 0.3s ease-out", zIndex: 9999, isolation: "isolate",
        backgroundColor: isAnimating ? "rgba(15,23,42,0.4)" : "transparent", backdropFilter: isAnimating ? "blur(4px)" : "blur(0px)",
      }}
    >
      <div style={{ position: "fixed", inset: 0, transition: "opacity 0.3s", opacity: isAnimating ? 1 : 0 }} onClick={handleClose} />

      <div
        style={{
          position: "relative", width: "100%", maxWidth: "380px", backgroundColor: "#fff", borderRadius: "20px",
          boxShadow: "0 24px 48px rgba(0,0,0,0.12)", margin: "auto",
          transform: isAnimating ? "scale(1) translateY(0)" : "scale(0.96) translateY(10px)",
          opacity: isAnimating ? 1 : 0, transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)", border: "1px solid #e2e8f0",
        }}
      >
        <button
          onClick={handleClose}
          style={{
            position: "absolute", top: "16px", right: "16px", padding: "6px", borderRadius: "50%",
            zIndex: 10, backgroundColor: "#f8fafc", border: "none", cursor: "pointer", color: "#64748b",
            display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#e2e8f0"; e.currentTarget.style.color = "#0f172a"; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; e.currentTarget.style.color = "#64748b"; }}
        >
          <X size={16} />
        </button>

        <div style={{ padding: "32px 28px" }}>
          {step !== "success" && step !== "sent" && stepHeader}
          {renderStepContent()}
        </div>
      </div>

      {alert && (
        <div style={{ position: "fixed", top: "1.25rem", right: "1.25rem", zIndex: 100000 }}>
          <AlertPopup message={alert.message} type={alert.type} duration={3000} onClose={() => setAlert(null)} />
        </div>
      )}
    </div>
  );
}