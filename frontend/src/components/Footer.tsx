import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Phone, Mail, MapPin, Shield, FileText, Lock, Activity, Cookie } from "lucide-react";
import logoImage from "../assets/meethub_updated_logo.png";

interface FooterProps {
  onLegalClick: (page: string) => void;
  // ✅ ADDED: Accept the scrollToSection function from App.tsx
  scrollToSection?: (id: string) => void; 
}

export function Footer({ onLegalClick, scrollToSection }: FooterProps) {
  const [isVisible, setIsVisible] = useState(false);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.1 }
    );

    if (footerRef.current) observer.observe(footerRef.current);

    return () => {
      if (footerRef.current) observer.unobserve(footerRef.current);
    };
  }, []);

  return (
    <>
      <style>{`
        .ft-container {
          display: flex;
          flex-direction: column;
          gap: 2.5rem;
        }
        .ft-brand { width: 100%; }
        .ft-links { width: 100%; }
        .ft-contact { width: 100%; }
        
        .ft-mobile-only { display: block; }
        .ft-desktop-only { display: none; }
        
        .ft-legal-mobile-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        
        .ft-bottom-bar {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1.5rem;
          margin-top: 3rem;
          padding-top: 2rem;
          border-top: 1px solid #1f2937;
        }
        .ft-legal-desktop-list { display: none; }

        @media (min-width: 768px) {
          .ft-container {
            flex-direction: row;
            justify-content: space-between;
          }
          .ft-brand { width: 35%; }
          .ft-links { width: 20%; }
          .ft-contact { width: 35%; }
          
          .ft-mobile-only { display: none; }
          .ft-desktop-only { display: block; }
          
          .ft-bottom-bar {
            flex-direction: row;
            justify-content: space-between;
            text-align: left;
          }
          .ft-legal-desktop-list {
            display: flex;
            align-items: center;
            gap: 1.5rem;
            flex-wrap: wrap;
          }
        }
      `}</style>

      <footer
        ref={footerRef}
        style={{ backgroundColor: "#0B162C" }}
        className="w-full py-12 md:py-16 text-white overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-6 md:px-8">
          
          <motion.div
            className="ft-container"
            initial={{ opacity: 0, y: 20 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.5 }}
          >
            
            {/* 1. BRAND COLUMN */}
            <div className="ft-brand flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <img 
                  src={logoImage} 
                  alt="Meethub Logo" 
                  className="h-10 w-auto object-contain" 
                />
                <span className="text-2xl font-bold tracking-tight text-white">Meethub</span>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                Empowering Businesses with Strength, Backed by Reliability, and Grounded in Stability. All-in-one meeting management — built for modern teams.
              </p>
            </div>

            {/* 2. QUICK LINKS / PRODUCT COLUMN */}
            <div className="ft-links flex flex-col gap-4">
              <h3 className="ft-mobile-only text-gray-500 font-bold text-xs tracking-widest uppercase mb-1">Product</h3>
              <h3 className="ft-desktop-only text-white font-bold text-sm tracking-widest uppercase mb-1">Quick Links</h3>
              
              <ul className="flex flex-col gap-4">
                {/* ✅ CHANGED: Replaced standard <a href> with scroll buttons */}
                <li>
                  <button onClick={() => scrollToSection?.("features")} className="text-gray-300 hover:text-white transition-colors text-sm font-medium text-left">
                    Features
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection?.("how-it-works")} className="text-gray-300 hover:text-white transition-colors text-sm font-medium text-left">
                    How It Works
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection?.("pricing")} className="text-gray-300 hover:text-white transition-colors text-sm font-medium text-left">
                    Pricing
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection?.("faq")} className="text-gray-300 hover:text-white transition-colors text-sm font-medium text-left">
                    FAQ
                  </button>
                </li>
              </ul>
            </div>

            {/* 3. CONTACT US COLUMN */}
            <div className="ft-contact flex flex-col gap-4">
              <h3 className="ft-mobile-only text-gray-500 font-bold text-xs tracking-widest uppercase mb-1 mt-2">Contact Us</h3>
              <h3 className="ft-desktop-only text-white font-bold text-sm tracking-widest uppercase mb-1">Contact Us</h3>
              
              <ul className="flex flex-col gap-4">
                <li className="flex items-start gap-3 text-gray-300 text-sm">
                  <Phone size={18} className="text-blue-400 shrink-0" />
                  <span>+91 9892440788</span>
                </li>
                <li className="flex items-start gap-3 text-gray-300 text-sm">
                  <Mail size={18} className="text-blue-400 shrink-0" />
                  <a href="mailto:info@averlonworld.com" className="hover:text-blue-400 transition-colors">info@averlonworld.com</a>
                </li>
                <li className="flex items-start gap-3 text-gray-300 text-sm">
                  <MapPin size={18} className="text-blue-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">5th Floor, Lodha Supremus - II, Phase - II,<br />Unit No. A-533/A-515, Road No. 22, Wagle<br />Industrial Estate, Thane West, Maharashtra,<br />400604, India</span>
                </li>
              </ul>
            </div>

            {/* 4. LEGAL COLUMN (MOBILE ONLY) */}
            <div className="ft-mobile-only flex flex-col gap-4 mt-4">
              <h3 className="text-gray-500 font-bold text-xs tracking-widest uppercase mb-1">Legal</h3>
              <ul className="ft-legal-mobile-list">
                <li>
                  <button onClick={() => onLegalClick("privacy")} className="flex items-center gap-3 text-gray-300 hover:text-white text-sm">
                    <Shield size={16} className="text-blue-400" /> Privacy Policy
                  </button>
                </li>
                <li>
                  <button onClick={() => onLegalClick("terms")} className="flex items-center gap-3 text-gray-300 hover:text-white text-sm">
                    <FileText size={16} className="text-blue-400" /> Terms of Service
                  </button>
                </li>
                <li>
                  <button onClick={() => onLegalClick("cookie")} className="flex items-center gap-3 text-gray-300 hover:text-white text-sm">
                    <Cookie size={16} className="text-blue-400" /> Cookie Policy
                  </button>
                </li>
                <li>
                  <button onClick={() => onLegalClick("security")} className="flex items-center gap-3 text-gray-300 hover:text-white text-sm">
                    <Lock size={16} className="text-blue-400" /> Security
                  </button>
                </li>
                <li>
                  <a href="https://meethub.statuspage.io" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-gray-300 hover:text-white text-sm">
                    <Activity size={16} className="text-blue-400" /> System Status
                  </a>
                </li>
              </ul>
            </div>
          </motion.div>

          {/* BOTTOM BAR: Copyright & Desktop Legal Links */}
          <div className="ft-bottom-bar">
            <p className="text-gray-400 text-sm text-center md:text-left">
              © {new Date().getFullYear()} Meethub. All rights reserved. Powered by Averlon.
            </p>

            <div className="ft-legal-desktop-list text-sm">
              <button onClick={() => onLegalClick("privacy")} className="text-gray-400 hover:text-white transition-colors">Privacy Policy</button>
              <button onClick={() => onLegalClick("terms")} className="text-gray-400 hover:text-white transition-colors">Terms of Service</button>
              <button onClick={() => onLegalClick("cookie")} className="text-gray-400 hover:text-white transition-colors">Cookie Policy</button>
              <button onClick={() => onLegalClick("security")} className="text-gray-400 hover:text-white transition-colors">Security</button>
              <a href="https://meethub.statuspage.io" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-white transition-colors">System Status</a>
            </div>
          </div>

        </div>
      </footer>
    </>
  );
}