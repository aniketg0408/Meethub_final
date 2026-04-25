import {
  X,
  Mail,
  Lock,
  User,
  Building2,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // ✅ Added navigate
import { AlertPopup } from "./AlertPopup";
import { AuthContext } from "../src/context/AuthContext";
import { syncCustomer, checkCustomerExists } from "../api/customerSync";
import { BACKEND_BASE_URL } from "../api/backendBaseUrl";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AccountType = "client" | "company";

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: "", color: "#e5e5e5" };
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  if (score <= 1) return { score, label: "Weak", color: "#ef4444" };
  if (score === 2) return { score, label: "Fair", color: "#f97316" };
  if (score === 3) return { score, label: "Good", color: "#eab308" };
  if (score === 4) return { score, label: "Strong", color: "#22c55e" };
  return { score, label: "Very strong", color: "#16a34a" };
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const navigate = useNavigate(); // ✅ Initialize navigate
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("client");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{
    message: string;
    type?: "success" | "error" | "info";
  } | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useContext(AuthContext);

  const passwordStrength = getPasswordStrength(password);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => setIsAnimating(true), 10);
    } else {
      setIsAnimating(false);
    }
  }, [isOpen]);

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
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY) * -1);
      }
    };
  }, [isOpen]);

  const handleClose = () => {
    setIsAnimating(false);
    setTimeout(() => {
      onClose();
      setEmail("");
      setPassword("");
      setName("");
      setAccountType("client");
      setIsSignUp(false);
      setAlert(null);
      setShowPassword(false);
    }, 300);
  };

  if (!isOpen && !isAnimating) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAlert(null);

    try {
      const apiUrl = BACKEND_BASE_URL;

      if (isSignUp) {
        let endpoint = "";
        let payload = {};

        if (accountType === "company") {
          endpoint = "/company/register";
          payload = { name, email, password };
        } else {
          endpoint = "/auth/register-client";
          payload = { name, email, password };
        }

        const registerRes = await fetch(`${apiUrl}${endpoint}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const registerData = await registerRes.json();

        if (!registerRes.ok) {
          setAlert({
            message:
              registerData.detail ||
              `Signup failed: ${registerData.message || "Unknown error"}`,
            type: "error",
          });
          setLoading(false);
          return;
        }

        // FIX 1: Always sync user to LMS regardless of accountType (company or client)
        try {
          const existsInLMS = await checkCustomerExists(email);
          if (!existsInLMS) {
            await syncCustomer({ name, email, source: "Meethub", password });
          }
        } catch (err) {
          console.warn("⚠️ LMS sync failed (non-blocking):", err);
        }

        const loginRes = await fetch(`${apiUrl}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const loginData = await loginRes.json();

        if (!loginRes.ok) {
          setAlert({
            message: loginData.detail || "Login after signup failed",
            type: "error",
          });
          setLoading(false);
          return;
        }

        const welcomeMessage =
          accountType === "company"
            ? "Company account created successfully! Welcome!"
            : "Client account created successfully! Welcome aboard!";

        setAlert({ message: welcomeMessage, type: "success" });
        setLoading(false);

        setTimeout(() => {
          login(loginData.access_token);
          handleClose();
        }, 1500);
      } else {
        const res = await fetch(`${apiUrl}/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (!res.ok) {
          setAlert({
            message:
              data.detail || "Login failed. Please check your credentials.",
            type: "error",
          });
          setLoading(false);
          return;
        }

        const welcomeBackMessage =
          data.account_type === "company"
            ? "Company login successful! Welcome back!"
            : "Login successful! Welcome back!";

        setAlert({ message: welcomeBackMessage, type: "success" });
        setLoading(false);

        setTimeout(() => {
          login(data.access_token);
          handleClose();
        }, 1500);
      }
    } catch (err: any) {
      console.error("Authentication error:", err);
      setAlert({
        message: err.message || "Something went wrong. Please try again.",
        type: "error",
      });
      setLoading(false);
    }
  };

  /* ─── Styles ─────────────────────────────────────────────────────── */

  const overlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    transition: "all 0.3s ease-out",
    zIndex: 9999,
    isolation: "isolate",
    overflowY: "auto",
    backgroundColor: isAnimating ? "rgba(10, 20, 40, 0.55)" : "transparent",
    backdropFilter: isAnimating ? "blur(8px)" : "blur(0px)",
  };

  const backdropStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    transition: "opacity 0.3s",
    opacity: isAnimating ? 1 : 0,
  };

  const modalStyle: React.CSSProperties = {
    position: "relative",
    width: "100%",
    maxWidth: "420px",
    backgroundColor: "#ffffff",
    borderRadius: "18px",
    boxShadow: "0 32px 64px -16px rgba(0,0,0,0.28)",
    margin: "auto",
    transform: isAnimating
      ? "scale(1) translateY(0)"
      : "scale(0.96) translateY(8px)",
    opacity: isAnimating ? 1 : 0,
    transition: "all 0.25s cubic-bezier(0.2, 0, 0, 1)",
    border: "1px solid rgba(255,255,255,0.12)",
    overflow: "hidden",
  };

  const headerBandStyle: React.CSSProperties = {
    background:
      "linear-gradient(160deg, #e8f4fd 0%, #f0f7ff 60%, #ffffff 100%)",
    padding: "20px 20px 14px",
    textAlign: "center",
  };

  const contentStyle: React.CSSProperties = {
    padding: "2px 18px 16px",
  };

  const iconContainerStyle: React.CSSProperties = {
    display: "inline-flex",
    height: "38px",
    width: "38px",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #38bdf8, #3b82f6)",
    borderRadius: "12px",
    marginBottom: "10px",
  };

  const titleStyle: React.CSSProperties = {
    margin: "0 0 2px",
    color: isSignUp ? "#7c3aed" : "#0f172a",
    fontSize: "16px",
    fontWeight: "700",
    letterSpacing: "-0.03em",
    fontFamily: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
  };

  const subtitleStyle: React.CSSProperties = {
    margin: 0,
    color: "#64748b",
    fontSize: "12px",
    lineHeight: "1.4",
    fontFamily: '"Inter", system-ui, sans-serif',
  };

  const formStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "12px",
    fontWeight: "500",
    color: "#374151",
    marginBottom: "4px",
    fontFamily: '"Inter", system-ui, sans-serif',
  };

  const inputBaseStyle: React.CSSProperties = {
    width: "100%",
    padding: "7px 12px",
    border: "1.5px solid #e2e8f0",
    borderRadius: "10px",
    outline: "none",
    transition: "border-color 0.2s, background 0.2s",
    fontSize: "12.5px",
    backgroundColor: "#f8fafc",
    fontFamily: '"Inter", system-ui, sans-serif',
    boxSizing: "border-box",
    color: "#0f172a",
  };

  const inputWithIconStyle: React.CSSProperties = {
    ...inputBaseStyle,
    paddingLeft: "36px",
  };

  const inputWithIconsStyle: React.CSSProperties = {
    ...inputWithIconStyle,
    paddingRight: "40px",
  };

  const iconLeft: React.CSSProperties = {
    position: "absolute",
    left: "10px",
    top: "50%",
    transform: "translateY(-50%)",
    height: "14px",
    width: "14px",
    color: "#94a3b8",
    pointerEvents: "none",
  };

  const ctaButtonStyle: React.CSSProperties = {
    width: "100%",
    padding: "9px 20px",
    background: isSignUp
      ? "linear-gradient(135deg, #a855f7, #ec4899)"
      : "linear-gradient(135deg, #38bdf8, #3b82f6)",
    color: "#ffffff",
    borderRadius: "12px",
    border: "none",
    cursor: loading ? "not-allowed" : "pointer",
    transition: "opacity 0.2s, transform 0.15s",
    fontWeight: "600",
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    opacity: loading ? 0.65 : 1,
    marginTop: "6px",
    fontFamily: '"Inter", system-ui, sans-serif',
    letterSpacing: "-0.01em",
  };

  const secondaryButtonStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 16px",
    border: "1.5px solid #e2e8f0",
    borderRadius: "12px",
    backgroundColor: "#f8fafc",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "600",
    color: "#374151",
    transition: "background 0.2s, border-color 0.2s",
    fontFamily: '"Inter", system-ui, sans-serif',
    letterSpacing: "-0.01em",
  };

  const closeButtonStyle: React.CSSProperties = {
    position: "absolute",
    top: "14px",
    right: "14px",
    padding: "5px",
    borderRadius: "50%",
    zIndex: 10,
    backgroundColor: "rgba(255,255,255,0.85)",
    border: "1px solid #e2e8f0",
    cursor: "pointer",
    color: "#64748b",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.15s",
  };

  const dividerStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    margin: "6px 0",
    color: "#94a3b8",
    fontSize: "12px",
  };

  const dividerLine: React.CSSProperties = {
    flex: 1,
    height: "1px",
    backgroundColor: "#e2e8f0",
  };

  const strengthSegments = 4;
  const filledSegments = Math.min(
    Math.ceil((passwordStrength.score / 5) * strengthSegments),
    strengthSegments,
  );

  return (
    <div style={overlayStyle}>
      <div style={backdropStyle} onClick={handleClose} />

      <div style={modalStyle} className="login-modal-meethub">
        <button
          onClick={handleClose}
          style={closeButtonStyle}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "#f1f5f9")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.85)")
          }
        >
          <X size={15} />
        </button>

        <div style={headerBandStyle}>
          <div style={iconContainerStyle}>
            {isSignUp ? (
              <User size={22} color="#fff" />
            ) : (
              <ShieldCheck size={22} color="#fff" strokeWidth={2.2} />
            )}
          </div>
          <h3 style={titleStyle}>
            {isSignUp ? "Create Account" : "Welcome Back"}
          </h3>
          <p style={subtitleStyle}>
            {isSignUp
              ? accountType === "company"
                ? "Register your company on Meethub"
                : "Create your Meethub account"
              : "Sign in to access your dashboard"}
          </p>
        </div>

        <div style={contentStyle}>
          {isSignUp && (
            <div style={{ marginBottom: "4px", marginTop: "10px" }}>
              <label style={labelStyle}>Register as</label>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                }}
              >
                {(["client", "company"] as AccountType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setAccountType(type)}
                    style={{
                      padding: "7px",
                      borderRadius: "10px",
                      border:
                        accountType === type
                          ? "2px solid #7c3aed"
                          : "1.5px solid #e2e8f0",
                      backgroundColor:
                        accountType === type ? "#f5f3ff" : "#f8fafc",
                      color: accountType === type ? "#7c3aed" : "#64748b",
                      cursor: "pointer",
                      fontSize: "13px",
                      fontWeight: accountType === type ? "600" : "500",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      fontFamily: '"Inter", system-ui, sans-serif',
                      transition: "all 0.15s",
                    }}
                  >
                    {type === "client" ? (
                      <User size={14} />
                    ) : (
                      <Building2 size={14} />
                    )}
                    {type === "client" ? "Individual" : "Company"}
                  </button>
                ))}
              </div>
              <p
                style={{
                  fontSize: "11.5px",
                  color: "#94a3b8",
                  marginTop: "6px",
                  textAlign: "center",
                  fontFamily: '"Inter", system-ui, sans-serif',
                }}
              >
                {accountType === "company"
                  ? "Manage staff and licenses"
                  : "Direct transcription access"}
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ ...formStyle, marginTop: isSignUp ? "4px" : "16px" }}
          >
            {isSignUp && (
              <div>
                <label style={labelStyle}>
                  {accountType === "company" ? "Company name" : "Full name"}
                </label>
                <div style={{ position: "relative" }}>
                  <User style={iconLeft} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    style={inputWithIconStyle}
                    placeholder={
                      accountType === "company" ? "Acme Inc." : "John Doe"
                    }
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = "#7c3aed";
                      e.currentTarget.style.backgroundColor = "#ffffff";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = "#e2e8f0";
                      e.currentTarget.style.backgroundColor = "#f8fafc";
                    }}
                  />
                </div>
              </div>
            )}

            <div>
              <label style={labelStyle}>Email Address</label>
              <div style={{ position: "relative" }}>
                <Mail style={iconLeft} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={inputWithIconStyle}
                  placeholder="you@example.com"
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = isSignUp
                      ? "#7c3aed"
                      : "#38bdf8";
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = "#e2e8f0";
                    e.currentTarget.style.backgroundColor = "#f8fafc";
                  }}
                />
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "5px",
                }}
              >
                <label style={{ ...labelStyle, marginBottom: 0 }}>
                  Password
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    // ✅ FIXED: Now closes the modal and navigates to the new page!
                    onClick={() => {
                      onClose();
                      navigate("/forgot-password");
                    }}
                    style={{
                      color: "#3b82f6",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "13px",
                      fontWeight: "500",
                      fontFamily: '"Inter", system-ui, sans-serif',
                      padding: 0,
                    }}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div style={{ position: "relative" }}>
                <Lock style={iconLeft} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  style={inputWithIconsStyle}
                  placeholder="••••••••"
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = isSignUp
                      ? "#7c3aed"
                      : "#38bdf8";
                    e.currentTarget.style.backgroundColor = "#ffffff";
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = "#e2e8f0";
                    e.currentTarget.style.backgroundColor = "#f8fafc";
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  style={{
                    position: "absolute",
                    right: "11px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "2px",
                    color: "#94a3b8",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {isSignUp && password.length > 0 && (
                <div style={{ marginTop: "8px" }}>
                  <div
                    style={{
                      display: "flex",
                      gap: "4px",
                      marginBottom: "6px",
                    }}
                  >
                    {Array.from({ length: strengthSegments }).map(
                      (_, i) => (
                        <div
                          key={i}
                          style={{
                            flex: 1,
                            height: "4px",
                            borderRadius: "99px",
                            backgroundColor:
                              i < filledSegments
                                ? passwordStrength.color
                                : "#e2e8f0",
                            transition: "background-color 0.3s",
                          }}
                        />
                      ),
                    )}
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: "600",
                        color: passwordStrength.color,
                        marginLeft: "4px",
                        whiteSpace: "nowrap",
                        fontFamily: '"Inter", system-ui, sans-serif',
                      }}
                    >
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      flexWrap: "wrap",
                    }}
                  >
                    {[
                      { label: "8+ chars", met: password.length >= 8 },
                      { label: "Uppercase", met: /[A-Z]/.test(password) },
                      { label: "Lowercase", met: /[a-z]/.test(password) },
                      { label: "Number", met: /[0-9]/.test(password) },
                    ].map(({ label, met }) => (
                      <span
                        key={label}
                        style={{
                          fontSize: "10.5px",
                          padding: "1px 6px",
                          borderRadius: "99px",
                          border: `1px solid ${met ? "#bbf7d0" : "#e2e8f0"}`,
                          backgroundColor: met ? "#f0fdf4" : "#f8fafc",
                          color: met ? "#16a34a" : "#94a3b8",
                          fontFamily: '"Inter", system-ui, sans-serif',
                        }}
                      >
                        {met ? "✓ " : "○ "}
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!isSignUp && (
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "7px",
                  color: "#374151",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontFamily: '"Inter", system-ui, sans-serif',
                  marginTop: "2px",
                }}
              >
                <input
                  type="checkbox"
                  style={{
                    width: "15px",
                    height: "15px",
                    accentColor: "#3b82f6",
                    borderRadius: "4px",
                  }}
                />
                Remember me
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              style={ctaButtonStyle}
              onMouseEnter={(e) => {
                if (!loading) e.currentTarget.style.opacity = "0.9";
              }}
              onMouseLeave={(e) => {
                if (!loading) e.currentTarget.style.opacity = "1";
              }}
            >
              <ShieldCheck size={16} strokeWidth={2.2} />
              {loading
                ? "Please wait…"
                : isSignUp
                  ? "Create Account"
                  : "Sign In"}
            </button>
          </form>

          <div style={{ marginTop: "10px" }}>
            {!isSignUp ? (
              <>
                <div style={dividerStyle}>
                  <span style={dividerLine} />
                  <span>Don't have an account?</span>
                  <span style={dividerLine} />
                </div>
                <button
                  onClick={() => {
                    setIsSignUp(true);
                    setAccountType("client");
                  }}
                  style={secondaryButtonStyle}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = "#f1f5f9";
                    e.currentTarget.style.borderColor = "#cbd5e1";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "#f8fafc";
                    e.currentTarget.style.borderColor = "#e2e8f0";
                  }}
                >
                  Create New Account
                </button>
              </>
            ) : (
              <p
                style={{
                  textAlign: "center",
                  fontSize: "13px",
                  color: "#64748b",
                  margin: 0,
                  fontFamily: '"Inter", system-ui, sans-serif',
                }}
              >
                Already have an account?{" "}
                <button
                  onClick={() => {
                    setIsSignUp(false);
                    setAccountType("client");
                  }}
                  style={{
                    color: "#3b82f6",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "600",
                    fontFamily: '"Inter", system-ui, sans-serif',
                    padding: 0,
                  }}
                >
                  Sign in
                </button>
              </p>
            )}
          </div>
        </div>
      </div>

      {alert && (
        <div
          style={{
            position: "fixed",
            top: "1.25rem",
            right: "1.25rem",
            zIndex: 100000,
          }}
        >
          <AlertPopup
            message={alert.message}
            type={alert.type}
            duration={3000}
            onClose={() => setAlert(null)}
          />
        </div>
      )}

      <style>{`
        @media (max-width: 420px) {
          .login-modal-meethub {
            max-width: calc(100% - 20px) !important;
          }
        }
        input[type="password"]::-ms-reveal,
        input[type="password"]::-ms-clear { display: none; }
      `}</style>
    </div>
  );
}
