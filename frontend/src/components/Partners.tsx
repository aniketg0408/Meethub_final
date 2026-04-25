import { motion } from "motion/react";
import { Award, Users, Globe, Briefcase, ArrowRight, ArrowLeft } from "lucide-react";

interface PartnersProps {
  onBack: () => void;
  onBecomePartner: () => void;
}

export function Partners({ onBack, onBecomePartner }: PartnersProps) {
  return (
    <div style={{ minHeight: "100vh", background: "#F8F8FC", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@300;400;500&display=swap');
        @keyframes ph-pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        .ph-back:hover { background: rgba(255,255,255,0.15) !important; }
        .ph-tab-inactive:hover { color: #374151 !important; background: #E2E2EF !important; }
        .ph-benefit-card:hover { transform: translateY(-4px) !important; box-shadow: 0 12px 32px rgba(99,102,241,0.1) !important; }
        .ph-cta-btn:hover { background: #4F46E5 !important; transform: translateY(-2px) !important; }

        /* ── RESPONSIVE CSS CLASSES ── */
        .ph-container { padding: 0 40px; }
        .ph-benefits-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 64px; }
        .ph-cta-card { border-radius: 24px; padding: 56px 48px; background: linear-gradient(135deg, #1E1B4B 0%, #312E81 60%, #4338CA 100%); display: grid; grid-template-columns: 1fr auto; gap: 32px; align-items: center; position: relative; overflow: hidden; }

        @media (max-width: 768px) {
          .ph-benefits-grid { grid-template-columns: 1fr; }
          .ph-cta-card { grid-template-columns: 1fr; text-align: center; padding: 40px 24px; }
          .ph-cta-btn { justify-self: center; margin: 0 auto; }
        }
        @media (max-width: 640px) {
          .ph-container { padding: 0 20px; }
          .ph-benefits-grid { gap: 12px; margin-bottom: 48px; }
        }
      `}</style>

      {/* ── HERO ── */}
      <section style={{ background: "linear-gradient(135deg, #1E1B4B 0%, #312E81 60%, #4338CA 100%)", padding: "136px 0 0", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(ellipse 60% 80% at 80% 20%, rgba(129,140,248,0.25) 0%, transparent 60%), radial-gradient(ellipse 40% 50% at 10% 80%, rgba(167,139,250,0.2) 0%, transparent 55%)" }} />
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(rgba(255,255,255,0.12) 1.2px, transparent 1.2px)", backgroundSize: "28px 28px" }} />

        <div className="ph-container" style={{ maxWidth: 1080, margin: "0 auto", position: "relative" }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>

            <div style={{ display: "flex", flexDirection: "column", maxWidth: 600 }}>
              <div>                
                <div style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase" as const, color: "#C7D2FE", background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.2)", borderRadius: 100, padding: "5px 14px", marginBottom: 18 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#A5B4FC", animation: "ph-pulse 2s ease-in-out infinite", display: "inline-block" }} />
                  Partner Network
                </div>
                <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(2rem, 4vw, 3.2rem)", fontWeight: 800, lineHeight: 1.1, color: "white", marginBottom: 20, letterSpacing: "-0.02em" }}>
                  Find a MeetHub Partner
                </h1>
                <p style={{ fontSize: 15, color: "rgba(255,255,255,0.65)", lineHeight: 1.75, maxWidth: 480 }}>
                  Our certified partners make your MeetHub experience smooth and productive — from subscription planning to full product implementation, customization, and team training.
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <svg viewBox="0 0 1440 48" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style={{ display: "block", width: "100%", marginTop: 60, marginBottom: -2 }}>
          <path d="M0 48 C360 0 1080 0 1440 48 L1440 48 L0 48Z" fill="#F8F8FC" />
        </svg>
      </section>

      {/* ── TABS ── */}
      <div style={{ display: "flex", justifyContent: "center", paddingTop: 20, paddingBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "inline-flex", background: "#F0F0FA", borderRadius: 10, padding: 4, gap: 2 }}>
            <button onClick={onBecomePartner} className="ph-tab-inactive" style={{
              padding: "7px 20px", fontSize: 13, fontWeight: 600, fontFamily: "inherit",
              color: "#6B7280", background: "transparent", border: "none", borderRadius: 7,
              cursor: "pointer", transition: "all 0.2s"
            }}>
              Become a partner
            </button>
            <button style={{
              padding: "7px 20px", fontSize: 13, fontWeight: 600, fontFamily: "inherit",
              color: "white", background: "#6366F1", border: "none", borderRadius: 7,
              cursor: "default", boxShadow: "0 2px 8px rgba(99,102,241,0.3)"
            }}>
              Partner directory
            </button>
          </div>
        </div>
      </div>

      {/* ── BODY ── */}
      <div style={{ padding: "64px 0 80px" }}>
        <div className="ph-container" style={{ maxWidth: 1080, margin: "0 auto" }}>

          {/* Intro */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
            style={{ textAlign: "center" as const, maxWidth: 720, margin: "0 auto 60px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" as const, color: "#6366F1", background: "white", border: "1.5px solid #C7D2FE", borderRadius: 100, padding: "5px 14px", marginBottom: 16 }}>
              <Users style={{ width: 12, height: 12 }} />
              Partner Directory
            </div>
            <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(1.5rem, 2.5vw, 2.1rem)", fontWeight: 800, color: "#1E1B4B", lineHeight: 1.2, marginBottom: 16 }}>
              MeetHub Partners can help you create and manage your workflow!
            </h2>
            <p style={{ fontSize: 14.5, color: "#6B7280", lineHeight: 1.8 }}>
              Our partners are there to make your MeetHub experience more pleasant and productive – from choosing a subscription plan to product implementation, customization, and employee training. MeetHub partners can also help you set up an integration with a third-party app or service. Browse our Partner Directory to find a MeetHub partner in your area and contact them directly or use the form below to get a price estimate for your MeetHub implementation project.
            </p>
          </motion.div>

          {/* Why label */}
          <p style={{ fontFamily: "'Syne', sans-serif", fontSize: "1.05rem", fontWeight: 800, color: "#4338CA", textAlign: "center" as const, marginBottom: 28 }}>
            Why work with MeetHub Partners?
          </p>

          {/* Benefit cards */}
          <div className="ph-benefits-grid">
            {[
              { icon: Award,     title: "Expert Knowledge",           desc: "Certified professionals with deep product expertise",                                                                                                               iconBg: "#EEF2FF", iconColor: "#6366F1", accent: "#818CF8" },
              { icon: Users,     title: "Personalized Support",       desc: "Tailored solutions for your specific business needs",                                                                                                               iconBg: "#ECFDF5", iconColor: "#059669", accent: "#34D399" },
              { icon: Globe,     title: "AI & Transcription Support", desc: "Guidance on Meethub's real-time Hinglish transcription, AI meeting summaries, key points extraction, and action item tracking",                                    iconBg: "#FFF7ED", iconColor: "#EA580C", accent: "#FB923C" },
              { icon: Briefcase, title: "End-to-End Implementation",  desc: "From initial setup to recording storage configuration, PDF export, and ongoing meeting data management",                                                            iconBg: "#F5F3FF", iconColor: "#7C3AED", accent: "#A78BFA" },
            ].map((item, i) => (
              <motion.div key={i} className="ph-benefit-card"
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 + i * 0.08 }}
                style={{ background: "white", borderRadius: 18, border: "1.5px solid #E0E7FF", padding: "28px 24px", display: "flex", gap: 18, alignItems: "flex-start", position: "relative" as const, overflow: "hidden", transition: "all 0.2s" }}>
                <div style={{ position: "absolute" as const, top: 0, left: 0, width: 4, height: "100%", background: item.accent }} />
                <div style={{ width: 46, height: 46, borderRadius: 12, background: item.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <item.icon style={{ width: 22, height: 22, color: item.iconColor }} />
                </div>
                <div>
                  <h3 style={{ fontFamily: "'Syne', sans-serif", fontSize: 15, fontWeight: 700, color: "#1E1B4B", marginBottom: 6 }}>{item.title}</h3>
                  <p style={{ fontSize: 13, color: "#6B7280", lineHeight: 1.65 }}>{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* CTA */}
          <motion.div className="ph-cta-card" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.6 }}>
            <div style={{ position: "absolute" as const, right: -60, top: -60, width: 240, height: 240, borderRadius: "50%", background: "radial-gradient(circle, rgba(167,139,250,0.3) 0%, transparent 70%)", pointerEvents: "none" }} />
            <div style={{ position: "relative" as const }}>
              <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" as const, color: "#A5B4FC", marginBottom: 10 }}>Join the network</p>
              <h2 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)", fontWeight: 800, color: "white", marginBottom: 12, lineHeight: 1.2 }}>
                Interested in becoming a partner?
              </h2>
              <p style={{ fontSize: 14, color: "rgba(255,255,255,0.65)", lineHeight: 1.75, maxWidth: 480, margin: "0 auto" }}>
                Join our network of certified partners and help businesses automate their meeting transcription, summarization, and collaboration with Meethub
              </p>
            </div>
            <button onClick={onBecomePartner} className="ph-cta-btn"
              style={{ display: "inline-flex", alignItems: "center", gap: 10, flexShrink: 0, background: "white", color: "#4338CA", padding: "16px 32px", borderRadius: 14, fontFamily: "inherit", fontSize: 14, fontWeight: 700, border: "none", cursor: "pointer", whiteSpace: "nowrap" as const, position: "relative" as const, zIndex: 1, boxShadow: "0 8px 24px rgba(0,0,0,0.2)", transition: "all 0.2s" }}>
              Become a Partner
              <ArrowRight style={{ width: 16, height: 16 }} />
            </button>
          </motion.div>

        </div>
      </div>
    </div>
  );
}