import { Menu, X, Phone, PhoneCall, LayoutDashboard, LogOut, Video, ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import logoImage from "../assets/meethub_updated_logo.png";
import { AnimatePresence, motion } from "framer-motion";

interface HeaderProps {
  onTryNowClick: () => void;
  onPartnersClick: () => void;
  scrollToSection: (id: string) => void;
  isLoggedIn?: boolean;
  hasActiveLicense?: boolean;
  onDashboardClick?: () => void;
  onTutorialsClick?: () => void;
  userEmail?: string;
  userName?: string;
  onLogout?: () => void;
}

export function Header({
  onTryNowClick,
  onPartnersClick,
  scrollToSection,
  isLoggedIn,
  hasActiveLicense,
  onDashboardClick,
  onTutorialsClick,
  userEmail = "",
  userName = "",
  onLogout,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // ✅ Proactively check cache on load
  const [activeLicenseVerified, setActiveLicenseVerified] = useState(() => {
    const token = localStorage.getItem("token");
    if (token) {
      return hasActiveLicense || localStorage.getItem("hasActiveLicense") === "true";
    }
    return false;
  });

  // ✅ Instantly unlock UI when checkout succeeds
  useEffect(() => {
    const handleLicenseActivation = () => {
      setActiveLicenseVerified(true);
      localStorage.setItem("hasActiveLicense", "true");
    };

    window.addEventListener("licenseActivated", handleLicenseActivation);
    return () => window.removeEventListener("licenseActivated", handleLicenseActivation);
  }, []);

  // ✅ Keep UI synced with AuthContext securely
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (isLoggedIn || token) {
      setActiveLicenseVerified(hasActiveLicense || localStorage.getItem("hasActiveLicense") === "true");
    } else {
      setActiveLicenseVerified(false);
    }
  }, [hasActiveLicense, isLoggedIn]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navItems = [
    { label: "Home", id: "home" },
    { label: "Features", id: "features" },
    { label: "How It Works", id: "how-it-works" },
    { label: "Pricing", id: "pricing" },
    { label: "FAQ", id: "faq" },
  ];

  const userInitial = userName ? userName.charAt(0).toUpperCase() : "U";

  return (
    <>
      <header
        style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
          background: "rgba(255, 255, 255, 0.98)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid #e2e8f0",
          boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
        }}
      >
        <div
          className="header-inner"
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            width: "100%", maxWidth: 1400, margin: "0 auto",
            padding: "0 20px", height: "72px"
          }}
        >
          {/* LOGO AREA */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", flexShrink: 0 }} onClick={() => scrollToSection("home")}>
            <img src={logoImage} alt="Meethub Logo" style={{ width: 32, height: 32, objectFit: "contain" }} />
            <span style={{ fontSize: "1.35rem", fontWeight: 800, color: "#0f172a", letterSpacing: "-0.02em" }}>Meethub</span>
          </div>

          {/* DESKTOP CENTER NAV */}
          <nav className="desktop-nav" style={{ display: "flex", alignItems: "center", gap: 24, flex: "1 1 auto", justifyContent: "center" }}>
            {navItems.map((item) => (
              <button
                key={item.id} onClick={() => scrollToSection(item.id)}
                style={{
                  background: "transparent", border: "none", padding: 0,
                  fontSize: "0.95rem", fontWeight: 500, color: "#475569",
                  cursor: "pointer", transition: "color 0.2s ease"
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = "#0ea5e9"}
                onMouseLeave={(e) => e.currentTarget.style.color = "#475569"}
              >
                {item.label}
              </button>
            ))}
            <button
                onClick={onPartnersClick}
                style={{
                  background: "transparent", border: "none", padding: 0,
                  fontSize: "0.95rem", fontWeight: 500, color: "#475569",
                  cursor: "pointer", transition: "color 0.2s ease"
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = "#0ea5e9"}
                onMouseLeave={(e) => e.currentTarget.style.color = "#475569"}
              >
                Partners
            </button>
          </nav>

          {/* DESKTOP RIGHT ACTIONS */}
          <div className="desktop-nav" style={{ display: "flex", alignItems: "center", gap: 20, flexShrink: 0, justifyContent: "flex-end" }}>
            
            {/* Contact Info matching reference */}
            <div 
              style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", paddingRight: 24, borderRight: "1px solid #e2e8f0" }}
              onClick={() => setShowCallModal(true)}
            >
              <Phone size={20} color="#475569" />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#1e293b", letterSpacing: "0.02em" }}>+91 98924 40788</span>
              </div>
            </div>

            {isLoggedIn ? (
              <div style={{ position: "relative" }} ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  style={{
                    background: "transparent", border: "none", padding: 0,
                    display: "flex", alignItems: "center", gap: 8, cursor: "pointer"
                  }}
                >
                  <div style={{
                    width: 30, height: 30, borderRadius: "50%", background: "#0ea5e9",
                    color: "white", display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "0.8rem", fontWeight: 700
                  }}>
                    {userInitial}
                  </div>
                  <ChevronDown size={14} color="#64748b" style={{ transition: "transform 0.2s", transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)" }} />
                </button>
                
                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      style={{
                        position: "absolute", top: "calc(100% + 16px)", right: 0,
                        background: "white", border: "1px solid #e2e8f0", borderRadius: 12,
                        boxShadow: "0 10px 40px rgba(0,0,0,0.08)", width: 260, overflow: "hidden", zIndex: 1000
                      }}
                    >
                      <div style={{ padding: "16px", borderBottom: "1px solid #f1f5f9" }}>
                        <p style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {userName || "User"}
                        </p>
                        <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {userEmail}
                        </p>
                      </div>

                      <div style={{ padding: "8px" }}>
                        {activeLicenseVerified ? (
                          <>
                            <button
                              onClick={() => { setDropdownOpen(false); onDashboardClick?.(); }}
                              style={{
                                width: "100%", display: "flex", alignItems: "center", gap: 12,
                                padding: "10px 12px", background: "transparent", border: "none",
                                borderRadius: 8, fontSize: "0.9rem", fontWeight: 500, color: "#334155",
                                cursor: "pointer", textAlign: "left", transition: "background 0.2s"
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = "#f8fafc"}
                              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                            >
                              <LayoutDashboard size={18} color="#0ea5e9" /> Dashboard
                            </button>
                            <button
                              onClick={() => { setDropdownOpen(false); onTutorialsClick?.(); }}
                              style={{
                                width: "100%", display: "flex", alignItems: "center", gap: 12,
                                padding: "10px 12px", background: "transparent", border: "none",
                                borderRadius: 8, fontSize: "0.9rem", fontWeight: 500, color: "#334155",
                                cursor: "pointer", textAlign: "left", transition: "background 0.2s"
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.background = "#f8fafc"}
                              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                            >
                              <Video size={18} color="#0ea5e9" /> Watch Tutorials
                            </button>
                          </>
                        ) : (
                          <div style={{ padding: "12px", textAlign: "center", background: "#f0f9ff", borderRadius: 8, margin: "4px" }}>
                            <p style={{ margin: "0 0 8px", fontSize: "0.85rem", color: "#0369a1", fontWeight: 600 }}>No Active Plan</p>
                            <button
                              onClick={() => { setDropdownOpen(false); scrollToSection("pricing"); }}
                              style={{
                                background: "#0ea5e9", color: "white", border: "none", padding: "8px 12px",
                                borderRadius: 6, fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", width: "100%"
                              }}
                            >
                              Upgrade Now
                            </button>
                          </div>
                        )}
                        <div style={{ height: 1, background: "#f1f5f9", margin: "8px 0" }} />
                        <button
                          onClick={() => { setDropdownOpen(false); onLogout?.(); }}
                          style={{
                            width: "100%", display: "flex", alignItems: "center", gap: 12,
                            padding: "10px 12px", background: "transparent", border: "none",
                            borderRadius: 8, fontSize: "0.9rem", fontWeight: 500, color: "#ef4444",
                            cursor: "pointer", textAlign: "left", transition: "background 0.2s"
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = "#fef2f2"}
                          onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                        >
                          <LogOut size={18} /> Logout
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                onClick={onTryNowClick}
                style={{
                  background: "#0ea5e9", border: "none",
                  padding: "10px 24px", borderRadius: 8, fontSize: "0.9rem", fontWeight: 600, color: "white",
                  cursor: "pointer", transition: "all 0.2s"
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "#0284c7" }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "#0ea5e9" }}
              >
                Sign In
              </button>
            )}
          </div>

          {/* MOBILE HAMBURGER ICON */}
          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(true)} style={{ background: "none", border: "none", padding: 8, cursor: "pointer", display: "none" }}>
            <Menu size={28} color="#0f172a" />
          </button>
        </div>
      </header>

      {/* CALL MODAL (Remains similar but cleaned up) */}
      <AnimatePresence>
        {showCallModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.4)", backdropFilter: "blur(4px)", zIndex: 1000 }}
              onClick={() => setShowCallModal(false)}
            />
            <div style={{ position: "fixed", inset: 0, zIndex: 1001, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, pointerEvents: "none" }}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }} transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                style={{ width: "100%", maxWidth: 400, background: "white", borderRadius: 16, padding: 32, boxShadow: "0 20px 40px rgba(0,0,0,0.1)", pointerEvents: "auto", position: "relative", textAlign: "center" }}
              >
                <button
                  onClick={() => setShowCallModal(false)}
                  style={{ position: "absolute", top: 16, right: 16, background: "#f1f5f9", border: "none", width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748b", transition: "all 0.2s" }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#e2e8f0"; e.currentTarget.style.color = "#0f172a"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "#f1f5f9"; e.currentTarget.style.color = "#64748b"; }}
                >
                  <X size={16} />
                </button>
                <div style={{ width: 64, height: 64, background: "#f0f9ff", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px" }}>
                  <PhoneCall size={28} color="#0ea5e9" />
                </div>
                <h2 style={{ margin: "0 0 8px", fontSize: "1.5rem", fontWeight: 800, color: "#0f172a" }}>Contact Support</h2>
                <p style={{ margin: "0 0 24px", fontSize: "0.95rem", color: "#64748b", lineHeight: 1.6 }}>Ready to upgrade your meeting experience? Our team is here to help.</p>
                <div style={{ background: "#f8fafc", borderRadius: 12, padding: 20, border: "1px solid #e2e8f0" }}>
                  <p style={{ margin: "0 0 6px", fontSize: "0.8rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", color: "#94a3b8" }}>Direct Line</p>
                  <a style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0ea5e9", textDecoration: "none", letterSpacing: "-0.02em" }}>+91 98924 40788</a>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* MOBILE MENU - Replicating your mobile reference */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000 }}
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 25, stiffness: 200 }}
              style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: "100%", maxWidth: 360, background: "white", zIndex: 1001, display: "flex", flexDirection: "column" }}
            >
              {/* Mobile Header */}
              <div style={{ padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #f1f5f9" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <img src={logoImage} alt="Logo" style={{ width: 28, height: 28, objectFit: "contain" }} />
                  <span style={{ fontSize: "1.2rem", fontWeight: 800, color: "#0f172a" }}>Meethub</span>
                </div>
                <button onClick={() => setMobileMenuOpen(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#0f172a" }}>
                  <X size={28} />
                </button>
              </div>

              {/* Mobile Nav Links */}
              <div style={{ padding: "16px 24px", flex: 1, overflowY: "auto" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => { scrollToSection(item.id); setMobileMenuOpen(false); }}
                      style={{ background: "none", border: "none", padding: "8px 0", textAlign: "left", fontSize: "1.1rem", fontWeight: 500, color: "#475569", cursor: "pointer" }}
                    >
                      {item.label}
                    </button>
                  ))}
                  <button
                    onClick={() => { onPartnersClick(); setMobileMenuOpen(false); }}
                    style={{ background: "none", border: "none", padding: "8px 0", textAlign: "left", fontSize: "1.1rem", fontWeight: 500, color: "#475569", cursor: "pointer" }}
                  >
                    Partners
                  </button>
                  
                </div>
                
                <div style={{ height: 1, background: "#f1f5f9", margin: "24px 0" }} />

                {/* Mobile Phone Number */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
                  <Phone size={20} color="#64748b" />
                  <span style={{ fontSize: "1.1rem", fontWeight: 600, color: "#475569" }}>+91 98924 40788</span>
                </div>

                {isLoggedIn ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    
                    {/* Exact Mobile Profile Layout Match */}
                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: "50%", background: "#0ea5e9",
                        color: "white", display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: "1.2rem", fontWeight: 700
                      }}>
                        {userInitial}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "#0f172a" }}>{userName || "User"}</p>
                        <p style={{ margin: "2px 0 0", fontSize: "0.9rem", color: "#64748b" }}>{userEmail}</p>
                      </div>
                    </div>

                    <div style={{ height: 1, background: "#f1f5f9", margin: "8px 0" }} />

                    {/* Dashboard / Upgrades */}
                    {activeLicenseVerified ? (
                      <>
                        <button
                          onClick={() => { setMobileMenuOpen(false); onDashboardClick?.(); }}
                          style={{
                            width: "100%",
                            padding: "16px 18px",
                            background: "linear-gradient(180deg, #eef6ff 0%, #e8f2ff 100%)",
                            color: "#0ea5e9",
                            border: "1px solid #dbeafe",
                            borderRadius: 20,
                            fontSize: "1rem",
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 10,
                            cursor: "pointer",
                            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.75)",
                          }}
                        >
                          <LayoutDashboard size={18} color="#0ea5e9" /> Dashboard
                        </button>
                        <button
                          onClick={() => { setMobileMenuOpen(false); onTutorialsClick?.(); }}
                          style={{
                            width: "100%",
                            padding: "16px 18px",
                            background: "linear-gradient(180deg, #eef6ff 0%, #e8f2ff 100%)",
                            color: "#0ea5e9",
                            border: "1px solid #dbeafe",
                            borderRadius: 20,
                            fontSize: "1rem",
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 10,
                            cursor: "pointer",
                            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.75)",
                          }}
                        >
                          <Video size={18} color="#0ea5e9" /> Watch Tutorial
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => { setMobileMenuOpen(false); onTutorialsClick?.(); }}
                          style={{
                            width: "100%",
                            padding: "16px 18px",
                            background: "linear-gradient(180deg, #eef6ff 0%, #e8f2ff 100%)",
                            color: "#0ea5e9",
                            border: "1px solid #dbeafe",
                            borderRadius: 20,
                            fontSize: "1rem",
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 10,
                            cursor: "pointer",
                            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.75)",
                          }}
                        >
                          <Video size={18} color="#0ea5e9" /> Watch Tutorial
                        </button>
                        <button
                          onClick={() => { setMobileMenuOpen(false); scrollToSection("pricing"); }}
                          style={{
                            width: "100%",
                            background: "#0ea5e9",
                            color: "white",
                            border: "none",
                            padding: "15px 18px",
                            borderRadius: 16,
                            fontSize: "1rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            boxShadow: "0 10px 24px rgba(14,165,233,0.22)",
                          }}
                        >
                          Upgrade Plan
                        </button>
                      </>
                    )}

                    {/* Bold Red Logout Button */}
                    <button
                      onClick={() => { setMobileMenuOpen(false); onLogout?.(); }}
                      style={{ 
                        width: "100%", padding: "14px", background: "#ef4444", color: "white", 
                        border: "none", borderRadius: 8, fontSize: "1rem", fontWeight: 600, 
                        display: "flex", alignItems: "center", justifyContent: "center", gap: 10, 
                        cursor: "pointer", marginTop: "10px" 
                      }}
                    >
                      <LogOut size={20} /> Logout
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => { onTryNowClick(); setMobileMenuOpen(false); }}
                    style={{ width: "100%", padding: "16px", background: "#0ea5e9", color: "white", border: "none", borderRadius: 8, fontSize: "1.05rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    Sign In
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <style>{`
        @media (max-width: 1024px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: flex !important; align-items: center; justify-content: center; }
        }
        @media (max-width: 480px) {
          .header-inner { padding: 0 12px !important; height: 64px !important; }
        }
      `}</style>
    </>
  );
}
