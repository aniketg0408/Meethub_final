import { useState, useContext, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Features } from "./components/Features";
import { HowItWorks } from "./components/HowItWorks";
import { FAQ } from "./components/FAQ";
import { PricingSection } from "./components/Pricing";
import { Footer } from "./components/Footer";
import { LoginModal } from "./components/LoginModal";
import { PrivacyPolicy } from "./components/PrivacyPolicy";
import { TermsOfService } from "./components/TermsOfService";
import { CookiePolicy } from "./components/CookiePolicy";
import { Security } from "./components/Security";
import { CheckoutPage } from "./components/Checkout";
import MeetingModule from "./meeting/MeetingModule";

// ✅ SINGLE SOURCE OF TRUTH
import { AuthContext } from "./src/context/AuthContext";

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  // ✅ Auth + license now come from Context
  const { user, isLoggedIn, logout, license, licenseLoading } =
    useContext(AuthContext);

  // ✅ UI-only state (allowed in App.tsx)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<
    "home" | "privacy" | "terms" | "cookie" | "security"
  >("home");

  const userEmail = user?.email || "";
  const userId = user?.id || "";

  console.log("App Render - Current State:", {
    isLoggedIn,
    userId,
    currentPath: location.pathname,
    userEmail,
  });

  // ✅ EFFECT 1: Handle redirect when user logs in
  useEffect(() => {
    // If user is logged in and on home page, redirect to dashboard
    if (isLoggedIn && userId && location.pathname === "/") {
      console.log("Redirecting from home to dashboard");
      navigate(`/${userId}/dashboard`, { replace: true });
    }
  }, [isLoggedIn, userId, location.pathname, navigate]);

  // ✅ EFFECT 2: Handle pending routes after login
  useEffect(() => {
    if (isLoggedIn && userId) {
      const pendingRoute = localStorage.getItem("pendingRoute");
      console.log("Checking pending route:", pendingRoute);

      if (pendingRoute) {
        localStorage.removeItem("pendingRoute");

        if (pendingRoute === "/checkout") {
          navigate("/checkout", { replace: true });
        } else if (pendingRoute.startsWith("/meeting")) {
          navigate(`/${userId}/dashboard`, { replace: true });
        } else if (pendingRoute.startsWith("/dashboard")) {
          navigate(`/${userId}/dashboard`, { replace: true });
        }
      }
    }
  }, [isLoggedIn, userId, navigate]);

  // ✅ EFFECT 3: Handle logout - redirect to home
  useEffect(() => {
    if (!isLoggedIn && location.pathname !== "/") {
      console.log("User logged out, redirecting to home");
      navigate("/", { replace: true });
    }
  }, [isLoggedIn, location.pathname, navigate]);

  /* -----------------------------------
     CHECKOUT PAGE
     ----------------------------------- */
  if (location.pathname.startsWith("/checkout")) {
    console.log("Rendering Checkout page");
    return <Checkout userId={userId} />;
  }

  /* -----------------------------------
     DASHBOARD + MEETING
     ----------------------------------- */
  if (location.pathname.startsWith(`/${userId}/dashboard`)) {
    console.log("Rendering MeetingModule for path:", location.pathname);

    const parts = location.pathname.split("/");
    const meetingCode =
      parts.length >= 5 && /^\d{6}$/.test(parts[4]) ? parts[4] : undefined;

    return (
      <MeetingModule
        userEmail={userEmail}
        userId={userId}
        onLogout={logout}
        initialMeetingCode={meetingCode}
      />
    );
  }

  /* -----------------------------------
     ROUTE GUARD (meeting) - for old meeting routes
     ----------------------------------- */
  if (location.pathname.startsWith("/meeting") && !isLoggedIn) {
    console.log("Route guard triggered for meeting");
    localStorage.setItem("pendingRoute", location.pathname);
    setIsAuthModalOpen(true);
    navigate("/", { replace: true });
    return null;
  }

  /* -----------------------------------
     STATIC PAGES
     ----------------------------------- */
  if (currentPage === "privacy")
    return <PrivacyPolicy onBack={() => setCurrentPage("home")} />;
  if (currentPage === "terms")
    return <TermsOfService onBack={() => setCurrentPage("home")} />;
  if (currentPage === "cookie")
    return <CookiePolicy onBack={() => setCurrentPage("home")} />;
  if (currentPage === "security")
    return <Security onBack={() => setCurrentPage("home")} />;

  /* -----------------------------------
     HOME PAGE
     ----------------------------------- */
  console.log("Rendering Home page");
  return (
    <div className="min-h-screen bg-white">
      <Header
        onTryNowClick={() => setIsAuthModalOpen(true)}
        isLoggedIn={isLoggedIn}
        userEmail={userEmail}
        onLogout={() => {
          logout();
          navigate("/", { replace: true });
        }}
        onMeetingClick={() => {
          if (isLoggedIn) {
            navigate(`/${userId}/dashboard`);
          } else {
            setIsAuthModalOpen(true);
          }
        }}
      />

      <main>
        <Hero
          onTryNowClick={() => {
            localStorage.setItem("pendingRoute", "/meeting");
            setIsAuthModalOpen(true);
          }}
        />

        <Features />
        <HowItWorks />

        <PricingSection
          isLoggedIn={isLoggedIn}
          onDownloadClick={() => {
            if (isLoggedIn) {
              navigate("/checkout");
            } else {
              localStorage.setItem("pendingRoute", "/checkout");
              setIsAuthModalOpen(true);
            }
          }}
        />
      </main>
      <FAQ />

      <Footer onLegalClick={(page) => setCurrentPage(page as any)} />

      <LoginModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}
