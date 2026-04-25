import { useState, useContext, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Features } from "./components/Features";
import { HowItWorks } from "./components/HowItWorks";
import { FAQ } from "./components/FAQ";
import { PricingSection } from "./components/Pricing";
import { Footer } from "./components/Footer";
import { LoginModal } from "./components/LoginModal";
// Removed PasswordResetModal import

import { PrivacyPolicy } from "./components/PrivacyPolicy";
import { TermsOfService } from "./components/TermsOfService";
import { CookiePolicy } from "./components/CookiePolicy";
import { Security } from "./components/Security";
import { CheckoutPage } from "./components/Checkout";
import { Partners } from "./components/Partners";
import { BecomePartner } from "./components/BecomePartner";
import { ContactSupportPage } from "./components/ContactSupportPage";
import { ForgotPassword } from "./components/ForgotPassword";
import { ResetPassword } from "./components/ResetPassword";

import { MeetingDetailView } from "./components/Meetingdetailview";

import MeetingModule from "./meeting/MeetingModule";

import { AuthContext } from "./src/context/AuthContext";
import { PaymentSuccess } from "./components/PaymentSuccess";
import Tutorial_Page from "./components/Tutorial_Page";

import gsap from "gsap";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function Loader() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const poweredRef = useRef<HTMLSpanElement>(null);
  const brandRef = useRef<HTMLSpanElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const POWERED = "Powered by ";
    const BRAND = "Averlon";

    if (poweredRef.current) poweredRef.current.textContent = "";
    if (brandRef.current) brandRef.current.textContent = "";

    const tl = gsap.timeline();

    tl.fromTo(wrapRef.current, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.inOut" });
    tl.fromTo(lineRef.current, { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.inOut" }, "-=0.7");

    POWERED.split("").forEach((c) => tl.call(() => { if (poweredRef.current) poweredRef.current.textContent += c; }, [], "+=0.055"));
    tl.call(() => {}, [], "+=0.2");
    BRAND.split("").forEach((c) => tl.call(() => { if (brandRef.current) brandRef.current.textContent += c; }, [], "+=0.08"));

    tl.fromTo(tagRef.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6 }, "+=0.25");
    tl.to(cursorRef.current, { opacity: 0, duration: 0.3, repeat: 3, yoyo: true }, "+=0.3");
    tl.to(wrapRef.current, { opacity: 0, duration: 0.7, ease: "power2.inOut" }, "+=0.2");

    return () => { tl.kill(); };
  }, []);

  return (
    <div
      ref={wrapRef}
      style={{
        position: "fixed", inset: 0, zIndex: 9999, opacity: 0, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#060D1A,#0B1628,#0D1F3C)",
      }}
    >
      <div style={{ position: "absolute", width: 700, height: 400, borderRadius: "50%", background: "radial-gradient(ellipse,rgba(11,94,215,.12),transparent 70%)", filter: "blur(20px)", pointerEvents: "none", }} />
      <div style={{ textAlign: "center", padding: "0 24px" }}>
        <div style={{ fontFamily: "'Plus Jakarta Sans','Inter',sans-serif", fontSize: "clamp(24px,3.5vw,42px)", fontWeight: 300, letterSpacing: "0.06em", display: "flex", alignItems: "center", whiteSpace: "nowrap", }}>
          <span ref={poweredRef} style={{ color: "#475569", letterSpacing: "0.08em" }} />
          <span ref={brandRef} style={{ background: "linear-gradient(135deg,#93C5FD,#DBEAFE,#fff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", fontWeight: 700, letterSpacing: "0.04em", }} />
          <span ref={cursorRef} style={{ display: "inline-block", width: 1.5, height: "0.9em", background: "#60A5FA", marginLeft: 4, verticalAlign: "middle", borderRadius: 1, boxShadow: "0 0 8px rgba(96,165,250,.6)", animation: "blink 1.1s ease-in-out infinite", }} />
        </div>
        <div ref={lineRef} style={{ marginTop: 16, height: 1, background: "linear-gradient(90deg,transparent,rgba(147,197,253,.7),transparent)", transform: "scaleX(0)", transformOrigin: "center", }} />
        <p ref={tagRef} style={{ marginTop: 20, fontSize: 13, opacity: 0, color: "#93C5FD", letterSpacing: "0.25em", textTransform: "uppercase", fontWeight: 500, fontFamily: "'Plus Jakarta Sans','Inter',sans-serif", }}>Empowering sales teams worldwide</p>
      </div>
      <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }`}</style>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    user,
    isLoggedIn,
    logout,
    hasActiveLicense,
    licenseLoading,
    token,
  } = useContext(AuthContext);

  const [, setLicenseActivatedAt] = useState(0);

  useEffect(() => {
    const handler = () => {
      localStorage.setItem("hasActiveLicense", "true");
      setLicenseActivatedAt(Date.now());
    };
    window.addEventListener("licenseActivated", handler);
    return () => window.removeEventListener("licenseActivated", handler);
  }, []);

  const effectiveHasActiveLicense =
    hasActiveLicense || localStorage.getItem("hasActiveLicense") === "true";

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState<
    "home" | "privacy" | "terms" | "cookie" | "security" | "partners" | "become-partner" | "contact-support"
  >("home");

  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 3200);
    return () => clearTimeout(t);
  }, []);

  const userEmail = user?.email || "";
  const userId = user?.id || "";

  useEffect(() => {
    const meetingMatch = location.pathname.match(/^\/meeting\/(\d{6})$/);
    if (!meetingMatch) return;

    const meetingCode = meetingMatch[1];
    if (!isLoggedIn) {
      sessionStorage.setItem("pendingMeetingJoin", meetingCode);
      setIsAuthModalOpen(true);
      return;
    }

    if (licenseLoading) return;

    sessionStorage.setItem("autoJoinMeeting", meetingCode);
    navigate(`/${userId}/dashboard`, { replace: true });
  }, [location.pathname, isLoggedIn, userId, navigate, licenseLoading]);

  useEffect(() => {
    if (!isLoggedIn || !userId) return;

    const pendingRoute = localStorage.getItem("pendingRoute");
    const pendingMeetingJoin = sessionStorage.getItem("pendingMeetingJoin");

    if (licenseLoading) return;

    if (pendingMeetingJoin) {
      sessionStorage.removeItem("pendingMeetingJoin");
      sessionStorage.setItem("autoJoinMeeting", pendingMeetingJoin);
      navigate(`/${userId}/dashboard`, { replace: true });
      return;
    }

    if (pendingRoute) {
      localStorage.removeItem("pendingRoute");
      if (pendingRoute === "/checkout") {
        navigate(`/${userId}/checkout`, { replace: true });
      } else if (pendingRoute.startsWith("/meeting/")) {
        const code = pendingRoute.split("/")[2];
        sessionStorage.setItem("autoJoinMeeting", code);
        navigate(`/${userId}/dashboard`, { replace: true });
      } else {
        navigate(pendingRoute, { replace: true });
      }
      return;
    }
  }, [isLoggedIn, userId, location.pathname, navigate, licenseLoading]);

  // ✅ Updated to support 'openLogin' from the new forgot/reset pages
  useEffect(() => {
    if ((location.state?.showLogin || location.state?.openLogin) && !isLoggedIn) {
      setIsAuthModalOpen(true);
      
      // Optional: Clear state so refresh doesn't trigger modal again
      window.history.replaceState({}, document.title, location.pathname);
    }
  }, [location.state, isLoggedIn, location.pathname]);

  // ✅ CRITICAL FIX: Prevent aggressive cache wiping during page refresh
  useEffect(() => {
    const activeToken = localStorage.getItem("token");
    
    if (!activeToken) {
      localStorage.removeItem("hasActiveLicense"); 
    }

    if (!activeToken && location.pathname !== "/") {
      if (location.pathname.match(/^\/meeting\/\d{6}$/)) return;
      // forgot-password and reset-password are included in publicPaths
      const publicPaths = ["/pricing", "/tutorials", "/privacy", "/terms", "/cookie", "/security", "/contact-support", "/forgot-password", "/reset-password"];
      if (publicPaths.some((p) => location.pathname.startsWith(p))) return;
      navigate("/", { replace: true });
    }
  }, [location.pathname, navigate]);

  const scrollToSection = (id: string) => {
    setCurrentPage("home");
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: y, behavior: "smooth" });
      }
    }, 300);
  };

  const handleLegalBack = () => {
    setCurrentPage("home");
    const jumpToFooter = () => {
      const footerElement = document.querySelector('footer');
      if (footerElement) {
        footerElement.scrollIntoView({ behavior: "smooth", block: "end" });
      } else {
        window.scrollTo({ top: 999999, behavior: "smooth" });
      }
    };
    setTimeout(jumpToFooter, 100);
    setTimeout(jumpToFooter, 800);
  };

  const renderHeader = () => (
    <Header
      onTryNowClick={() => setIsAuthModalOpen(true)}
      onPartnersClick={() => setCurrentPage("partners")}
      scrollToSection={scrollToSection}
      isLoggedIn={isLoggedIn}
      hasActiveLicense={effectiveHasActiveLicense}
      onDashboardClick={() => { if (userId) navigate(`/${userId}/dashboard`); }}
      onTutorialsClick={() => navigate("/tutorials")}
      userEmail={user?.email || ""}
      userName={user?.name || ""}
      onLogout={logout}
    />
  );

  if (userId && location.pathname.match(new RegExp(`^/${userId}/dashboard/recentMeeting/[^/]+$`))) {
    if (!isLoggedIn) { localStorage.setItem("pendingRoute", location.pathname); return null; }
    if (!token) return null;

    const meetingId = location.pathname.split("/").pop();
    if (!meetingId) { navigate(`/${userId}/dashboard/recentMeeting`); return null; }
    const from = location.state?.from ?? "recent";

    return (
      <MeetingDetailView
        meetingId={meetingId}
        onBack={() => {
          if (from === "dashboard") navigate(`/${userId}/dashboard`);
          else navigate(`/${userId}/dashboard/recentMeeting`);
        }}
        token={token}
      />
    );
  }

  if (location.pathname === `/${userId}/checkout` || location.pathname === "/checkout") {
    if (!isLoggedIn) {
      localStorage.setItem("pendingRoute", "/checkout");
      return (
        <div className="min-h-screen relative">
          <div className="filter blur-sm brightness-90">
            {renderHeader()}
            <main className="pt-[130px]"><Hero onGetDemoClick={() => setCurrentPage("contact-support")} /></main>
          </div>
          <LoginModal isOpen={true} onClose={() => navigate("/", { replace: true })} />
        </div>
      );
    }

    const pendingCheckoutData = localStorage.getItem("pendingCheckout");
    let checkoutState = location.state;

    if (!checkoutState) {
      const stored = localStorage.getItem("pendingCheckout");
      if (stored) { try { checkoutState = JSON.parse(stored); } catch {} }
    }
    if (!checkoutState && pendingCheckoutData) {
      try { checkoutState = JSON.parse(pendingCheckoutData); } catch {}
    }

    if (!checkoutState?.licenseType) {
      return (<div className="min-h-screen flex items-center justify-center"><p>Please select a plan again.</p></div>);
    }

    return (
      <CheckoutPage
        selectedPlan={checkoutState.licenseType}
        initialBillingCycle={checkoutState.billingCycle || "monthly"}
        onBack={() => { localStorage.removeItem("pendingCheckout"); navigate(-1); }}
      />
    );
  }

  if (location.pathname === "/payment-success") {
    return (<div className="min-h-screen relative"><ScrollToTop /><PaymentSuccess /></div>);
  }

  if (location.pathname.startsWith(`/${userId}/dashboard`)) {
    if (!isLoggedIn) { localStorage.setItem("pendingRoute", location.pathname); return null; }
    const meetingMatch = location.pathname.match(/\/meeting\/(\d{6})/);
    const meetingCode = meetingMatch ? meetingMatch[1] : undefined;
    return (
      <MeetingModule
        userEmail={userEmail}
        userId={userId}
        onLogout={logout}
        initialMeetingCode={meetingCode}
        hasActiveLicense={effectiveHasActiveLicense}
      />
    );
  }

  // ✅ New Dedicated Pages for Forgot & Reset Password
  if (location.pathname === "/forgot-password") {
    return (
      <div className="min-h-screen relative">
        <ScrollToTop />
        <ForgotPassword />
      </div>
    );
  }

  if (location.pathname === "/reset-password") {
    return (
      <div className="min-h-screen relative">
        <ScrollToTop />
        <ResetPassword />
      </div>
    );
  }

  if (location.pathname === "/pricing") {
    return (
      <div className="min-h-screen relative">
        <ScrollToTop />
        {renderHeader()}
        <main className="pt-[90px]">
          <PricingSection
            onPlanSelect={(plan, billingCycle) => {
              const isLoggedIn = !!localStorage.getItem("token");
              localStorage.setItem("pendingCheckout", JSON.stringify({ licenseType: plan, billingCycle }));
              if (!isLoggedIn) {
                localStorage.setItem("pendingRoute", "/checkout");
                setIsAuthModalOpen(true);
              } else {
                navigate(`/${userId}/checkout`, { state: { licenseType: plan, billingCycle } });
              }
            }}
            onBuyNow={(plan, billingCycle) => {
              const data = { licenseType: plan, billingCycle };
              localStorage.setItem("pendingCheckout", JSON.stringify(data));
              navigate(`/${userId}/checkout`, { state: data });
            }}
            onContactSales={() => setCurrentPage("contact-support")}
          />
        </main>
        <LoginModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      </div>
    );
  }

  if (location.pathname === "/tutorials") {
    return (
      <div className="min-h-screen relative">
        <ScrollToTop />
        <main>
          <Tutorial_Page onBackHome={() => navigate("/")} />
        </main>
      </div>
    );
  }

  if (currentPage === "contact-support") {
    return (
      <>
        {renderHeader()}
        <main className="pt-[90px]">
          <ContactSupportPage onBack={() => { setCurrentPage("home"); setTimeout(() => { document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' }); }, 300); }} initialType="sales" />
        </main>
      </>
    );
  }

  if (currentPage === "privacy") return (<>{renderHeader()}<PrivacyPolicy onBack={handleLegalBack} /></>);
  if (currentPage === "terms") return (<>{renderHeader()}<TermsOfService onBack={handleLegalBack} /></>);
  if (currentPage === "cookie") return (<>{renderHeader()}<CookiePolicy onBack={handleLegalBack} /></>);
  if (currentPage === "security") return (<>{renderHeader()}<Security onBack={handleLegalBack} /></>);

  if (currentPage === "partners") {
    return (
      <>
        {renderHeader()}
        <div className={isAuthModalOpen ? "filter blur-sm brightness-90 pt-[90px]" : "pt-[90px]"}><Partners onBack={() => setCurrentPage("home")} onBecomePartner={() => setCurrentPage("become-partner")} /></div>
        <LoginModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      </>
    );
  }

  if (currentPage === "become-partner") {
    return (
      <>
        {renderHeader()}
        <div className={isAuthModalOpen ? "filter blur-sm brightness-90 pt-[90px]" : "pt-[90px]"}><BecomePartner onBack={() => setCurrentPage("partners")} onPartnersClick={() => setCurrentPage("partners")} /></div>
        <LoginModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      </>
    );
  }

  return (
    <div className="min-h-screen relative">
      <ScrollToTop />
      {loading && <Loader />}
      <div className={isAuthModalOpen ? "filter blur-sm brightness-90" : ""}>
        {renderHeader()}
        <main>
          <Hero onGetDemoClick={() => setCurrentPage("contact-support")} />
          <Features />
          <HowItWorks />
          <PricingSection
            onPlanSelect={() => { setIsAuthModalOpen(true); }}
            onBuyNow={(plan, billingCycle) => {
              const data = { licenseType: plan, billingCycle };
              localStorage.setItem("pendingCheckout", JSON.stringify(data));
              navigate(`/${userId}/checkout`, { state: data });
            }}
            onContactSales={() => setCurrentPage("contact-support")}
          />
        </main>
        <FAQ onNavigateToContact={() => setCurrentPage("contact-support")} />
        <Footer onLegalClick={(page) => setCurrentPage(page as any)} scrollToSection={scrollToSection} />
      </div>

      <LoginModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          const pendingMeetingJoin = sessionStorage.getItem("pendingMeetingJoin");
          if (pendingMeetingJoin && !isLoggedIn) {
            sessionStorage.removeItem("pendingMeetingJoin");
            navigate("/", { replace: true });
          }
        }}
      />
    </div>
  );
}
