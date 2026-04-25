import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  DollarSign, Users, Package, ShoppingCart,
  UserCheck, Zap, Video, Globe, FileText,
  Shield, Clock, Headphones,
} from "lucide-react";

/* ─── Data ─────────────────────────────────────────────────────────────── */

const tickerFeatures = [
  { icon: Video,        title: "Real-Time Transcription",  sub: "Every word, live on screen."             },
  { icon: Users,        title: "Multi-User Support",        sub: "Unlimited participants, zero hassle."    },
  { icon: Headphones,   title: "Crystal Audio Quality",     sub: "Noise-filtered, accent-aware."           },
  { icon: Globe,        title: "Hinglish Support",          sub: "Native Hinglish model built-in."         },
  { icon: Zap,          title: "AI Summaries",              sub: "Key insights distilled instantly."       },
  // FIX: Removed "DOCX" — docs only mention PDF export + clipboard for meeting code
  { icon: FileText,     title: "Export & Share",            sub: "PDF report or copy meeting code."        },
  // FIX: Changed "HD video" to "audio" — docs confirm audio-only recordings
  { icon: Package,      title: "Meeting Recording",         sub: "Audio stored securely in the cloud."     },
  { icon: Shield,       title: "Privacy First",             sub: "Safe login, secure passwords, role-based access"       },
  // FIX: Removed "Self-Hosted" — Meethub uses Cloudinary & Perplexity AI (external services)
  { icon: ShoppingCart, title: "Cloud Storage",             sub: "RecordinJJgs stored online, always safe."  },
  { icon: Clock,        title: "Smart Timestamps",          sub: "Jump to any moment in seconds."          },
  { icon: DollarSign,   title: "Real-time Streaming",       sub: "Zero-lag live text output."              },
  { icon: UserCheck,    title: "Host Controls",             sub: "Role-based permissions & moderation."    },
];

const quickCards = [
  { title: "Real-Time Transcription", icon: Video,     color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" },
  { title: "Multi-User Support",      icon: Users,     color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
  { title: "AI Summaries",            icon: Zap,       color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  { title: "Action Items & To-Dos",   icon: FileText,  color: "#E11D48", bg: "#FFF1F2", border: "#FECDD3" },
  // FIX: subtitle updated to "audio" to match docs
  { title: "Meeting Recording",       icon: Package,   color: "#0D9488", bg: "#F0FDFA", border: "#99F6E4" },
  { title: "Privacy First",           icon: Shield,    color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
];

const detailCards = [
  {
    title: "Real-time Streaming",
    icon: DollarSign,
    description: "Live transcription as your meeting unfolds, word by word.",
    bullets: ["Zero-lag audio capture", "Live text output on screen", "Smooth and uninterrupted updates"],
    accent: "#0EA5E9",
    bg: "#EFF6FF",
    border: "#BAE6FD",
    iconGrad: "linear-gradient(135deg, #38BDF8, #0EA5E9)",
  },
  // FIX: Was "Self-Hosted Meetings" — docs confirm Meethub uses Cloudinary for cloud storage,
  //      not self-hosting. Updated to "Secure Cloud Storage" to match documented architecture.
  {
    title: "Secure Cloud Storage",
    icon: Package,
    description: "Meeting recordings are securely saved for easy access anytime.",
    bullets: ["Scalable storage", "secure deletion with tracking", "easy dashboard access anytime"],
    accent: "#059669",
    bg: "#ECFDF5",
    border: "#A7F3D0",
    iconGrad: "linear-gradient(135deg, #34D399, #059669)",
  },
  // FIX: Removed "Auto speaker diarization" — docs only describe speaker_type field (user/company),
  //       not full diarization. Updated bullets to match documented VAD + Whisper pipeline.
  {
    title: "Smart Voice Detection",
    icon: ShoppingCart,
    description: "Captures only meaningful speech for accurate transcription.",
    bullets: ["Detects when someone is speaking", "Noise & silence filtering", "Supports Hinglish mixed speech"],
    accent: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
    iconGrad: "linear-gradient(135deg, #FBBF24, #D97706)",
  },
  {
    title: "Host Controls",
    icon: Users,
    description: "Full control over your meeting experience.",
    bullets: ["Mute, remove, or admit participants", "Waiting room management", "Role-based access control"],
    accent: "#6366F1",
    bg: "#F5F3FF",
    border: "#DDD6FE",
    iconGrad: "linear-gradient(135deg, #818CF8, #6366F1)",
  },
];

/* ─── Component ─────────────────────────────────────────────────────────── */

export function Features() {
  const [isVisible,      setIsVisible]      = useState(false);
  const [isCardsVisible, setIsCardsVisible] = useState(false);
  const [tickerIndex,    setTickerIndex]    = useState(0);
  const [tickerDir,      setTickerDir]      = useState(1);
  const [progress,       setProgress]       = useState(0);

  const sectionRef  = useRef<HTMLElement>(null);
  const cardsRef    = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progRef     = useRef<ReturnType<typeof setInterval> | null>(null);

  /* intersection observers */
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setIsVisible(true); }, { threshold: 0.1 }
    );
    if (sectionRef.current) obs.observe(sectionRef.current);
    return () => { if (sectionRef.current) obs.unobserve(sectionRef.current); };
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setIsCardsVisible(true); }, { threshold: 0.1 }
    );
    if (cardsRef.current) obs.observe(cardsRef.current);
    return () => { if (cardsRef.current) obs.unobserve(cardsRef.current); };
  }, []);

  /* ticker auto-advance */
  const startTicker = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (progRef.current)     clearInterval(progRef.current);
    setProgress(0);
    let p = 0;
    progRef.current = setInterval(() => {
      p += 1;
      setProgress(p);
      if (p >= 100) clearInterval(progRef.current!);
    }, 32);
    intervalRef.current = setInterval(() => {
      setTickerDir(1);
      setTickerIndex(prev => (prev + 1) % tickerFeatures.length);
      startTicker();
    }, 3200);
  };

  useEffect(() => {
    startTicker();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (progRef.current)     clearInterval(progRef.current);
    };
  }, []);

  const goTo = (i: number) => {
    setTickerDir(i > tickerIndex ? 1 : -1);
    setTickerIndex(i);
    startTicker();
  };

  /* ── JSX ── */
  return (
    <>
      <style>{`
        /* ── Section shell ── */
        .f-section {
          background: linear-gradient(180deg, #f0f6ff 0%, #ffffff 100%);
          padding: 96px 0 80px;
          position: relative;
          overflow: hidden;
        }
        .f-section::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 4px;
          background: linear-gradient(90deg, #0EA5E9, #6366F1, #A855F7);
        }
        /* subtle grid bg */
        .f-section::after {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.045) 1px, transparent 1px);
          background-size: 56px 56px;
          pointer-events: none;
          z-index: 0;
        }

        .f-wrap {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 48px;
          position: relative;
          z-index: 1;
        }

        /* ── Section header ── */
        .f-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: #EFF6FF;
          border: 1px solid #BAE6FD;
          border-radius: 100px;
          padding: 5px 16px;
          font-size: 0.7rem;
          font-weight: 700;
          color: #0EA5E9;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 16px;
        }
        .f-heading {
          font-size: clamp(1.9rem, 3.5vw, 2.7rem);
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.03em;
          line-height: 1.1;
          margin: 0 0 14px;
        }
        .f-heading-grad {
          background: linear-gradient(90deg, #0EA5E9, #6366F1);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .f-sub {
          font-size: 1rem;
          color: #64748b;
          line-height: 1.75;
          max-width: 540px;
          margin: 0 auto;
        }

        /* ── SECTION 1: quick-cards + ticker ── */
        .f-mid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 48px;
          align-items: stretch;
          margin-bottom: 96px;
        }

        /* Quick cards grid */
        .f-quick-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .f-quick-card {
          border-radius: 16px;
          padding: 18px 16px 14px;
          position: relative;
          overflow: hidden;
          transition: transform 0.22s ease, box-shadow 0.22s ease;
          cursor: default;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .f-quick-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 32px rgba(0,0,0,0.09);
        }
        .f-quick-icon {
          width: 40px; height: 40px;
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .f-quick-title {
          font-size: 0.78rem;
          font-weight: 700;
          color: #0f172a;
          line-height: 1.35;
          position: relative; z-index: 1;
        }
        /* decorative corner blob */
        .f-quick-blob {
          position: absolute;
          bottom: -18px; right: -18px;
          width: 60px; height: 60px;
          border-radius: 50%;
          opacity: 0.28;
          pointer-events: none;
        }

        /* Ticker */
        .f-ticker {
          background: #fff;
          border: 1.5px solid #e0e7ff;
          border-radius: 22px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-shadow: 0 4px 24px rgba(99,102,241,0.07);
        }
        .f-ticker-vp {
          flex: 1;
          position: relative;
          overflow: hidden;
          min-height: 200px;
        }
        .f-ticker-slide {
          position: absolute;
          inset: 0;
          padding: 32px 32px 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .f-ticker-icon {
          width: 48px; height: 48px;
          border-radius: 13px;
          display: flex; align-items: center; justify-content: center;
        }
        .f-ticker-title {
          font-size: 1.15rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.02em;
          margin: 0;
        }
        .f-ticker-sub {
          font-size: 0.88rem;
          color: #64748b;
          line-height: 1.55;
          margin: 0;
        }
        .f-ticker-prog-track {
          height: 3px;
          background: #eef0f9;
          border-radius: 2px;
          overflow: hidden;
          margin-top: 4px;
        }
        .f-ticker-bar {
          border-top: 1px solid #e8ecf8;
          padding: 14px 24px;
          display: flex;
          align-items: center;
          gap: 7px;
          flex-wrap: wrap;
        }
        .f-ticker-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          background: #dde0f0;
          border: none;
          padding: 0;
          cursor: pointer;
          transition: all 0.3s;
        }
        .f-ticker-dot.active {
          width: 22px;
          border-radius: 4px;
          background: #6366F1;
        }
        .f-ticker-count {
          font-size: 0.72rem;
          color: #94a3b8;
          font-weight: 600;
          margin-left: auto;
        }

        /* ── SECTION 2: detail cards ── */
        .f-detail-header {
          text-align: center;
          margin-bottom: 44px;
        }
        .f-detail-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 18px;
          align-items: stretch;
        }
        .f-detail-card {
          border-radius: 22px;
          padding: 30px;
          position: relative;
          overflow: hidden;
          transition: transform 0.22s ease, box-shadow 0.22s ease;
          display: flex;
          flex-direction: column;
          gap: 0;
          height: 100%;
          box-sizing: border-box;
        }
        .f-detail-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 16px 40px rgba(99,102,241,0.12);
        }
        .f-detail-card::after {
          content: '';
          position: absolute;
          bottom: -28px; right: -28px;
          width: 100px; height: 100px;
          border-radius: 50%;
          opacity: 0.3;
          pointer-events: none;
          transition: opacity 0.22s;
        }
        .f-detail-card:hover::after { opacity: 0.6; }
        .f-detail-icon {
          width: 48px; height: 48px;
          border-radius: 13px;
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 18px;
          position: relative; z-index: 1;
          transition: transform 0.22s;
        }
        .f-detail-card:hover .f-detail-icon { transform: scale(1.1); }
        .f-detail-title {
          font-size: 0.97rem;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 8px;
          position: relative; z-index: 1;
          letter-spacing: -0.01em;
        }
        .f-detail-desc {
          font-size: 0.82rem;
          color: #64748b;
          line-height: 1.6;
          margin-bottom: 18px;
          position: relative; z-index: 1;
        }
        .f-bullets {
          list-style: none;
          padding: 0; margin: 0;
          display: flex; flex-direction: column;
          gap: 8px;
          position: relative; z-index: 1;
        }
        .f-bullet {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          font-size: 0.78rem;
          color: #374151;
          line-height: 1.45;
        }
        .f-bullet-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 4px;
        }

        /* ─── RESPONSIVE ─────────────────────────────── */
        @media (max-width: 1024px) {
          .f-wrap { padding: 0 32px; }
          .f-mid { grid-template-columns: 1fr; gap: 32px; margin-bottom: 64px; }
          .f-detail-grid { grid-template-columns: repeat(2, 1fr); gap: 16px; }
        }

        @media (max-width: 767px) {
          .f-section { padding: 72px 0 60px; }
          .f-wrap { padding: 0 18px; }
          .f-mid { gap: 28px; margin-bottom: 52px; }
          .f-quick-grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
          .f-ticker-slide { padding: 24px 22px 18px; }
          .f-ticker-title { font-size: 1rem; }
          .f-detail-grid { grid-template-columns: 1fr; gap: 14px; }
          .f-detail-card { padding: 24px; }
          .f-heading { font-size: clamp(1.6rem, 6.5vw, 2.2rem); }
        }

        @media (max-width: 480px) {
          .f-quick-grid { grid-template-columns: repeat(3, 1fr); gap: 8px; }
          .f-quick-card { padding: 14px 10px 10px; }
          .f-quick-title { font-size: 0.68rem; }
          .f-quick-icon { width: 34px; height: 34px; border-radius: 8px; }
        }
      `}</style>

      <section ref={sectionRef} id="features" className="f-section">
        <div className="f-wrap">

          {/* ── Header ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isVisible ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.55 }}
            style={{ textAlign: "center", marginBottom: "64px" }}
          >
            <div className="f-eyebrow">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              Features
            </div>
            <h2 className="f-heading">
              Everything You Need to{" "}
              <span className="f-heading-grad">Run Smarter Meetings</span>
            </h2>
            {/* FIX: Updated sub-description to accurately reflect the documented pipeline */}
            <p className="f-sub">
              Meethub captures, transcribes, and analyzes your conversations in real-time —
              giving you AI summaries, action items, and insights the moment your meeting ends.
            </p>
          </motion.div>

          {/* ── Middle: quick cards + ticker ── */}
          <div className="f-mid">

            {/* Quick cards */}
            <motion.div
              initial={{ opacity: 0, x: -36 }}
              animate={isVisible ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6 }}
            >
              <div className="f-quick-grid">
                {quickCards.map((c, i) => {
                  const Icon = c.icon;
                  return (
                    <motion.div
                      key={i}
                      className="f-quick-card"
                      style={{ background: c.bg, border: `1.5px solid ${c.border}` }}
                      initial={{ opacity: 0, y: 18 }}
                      animate={isVisible ? { opacity: 1, y: 0 } : {}}
                      transition={{ duration: 0.4, delay: 0.07 * i }}
                    >
                      <div className="f-quick-icon" style={{ background: c.border }}>
                        <Icon size={18} color={c.color} strokeWidth={2} />
                      </div>
                      <div className="f-quick-title">{c.title}</div>
                      <div className="f-quick-blob" style={{ background: c.border }} />
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Ticker */}
            <motion.div
              initial={{ opacity: 0, x: 36 }}
              animate={isVisible ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <div className="f-ticker">
                <div className="f-ticker-vp">
                  <AnimatePresence mode="popLayout" initial={false} custom={tickerDir}>
                    {(() => {
                      const f = tickerFeatures[tickerIndex];
                      const Icon = f.icon;
                      const c = quickCards[tickerIndex % quickCards.length];
                      return (
                        <motion.div
                          key={tickerIndex}
                          className="f-ticker-slide"
                          custom={tickerDir}
                          initial={{ x: tickerDir * 80, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          exit={{ x: tickerDir * -80, opacity: 0 }}
                          transition={{ duration: 0.36, ease: "easeInOut" }}
                        >
                          <div className="f-ticker-icon" style={{ background: c.border }}>
                            <Icon size={22} color={c.color} strokeWidth={2} />
                          </div>
                          <p className="f-ticker-title">{f.title}</p>
                          <p className="f-ticker-sub">{f.sub}</p>
                          <div className="f-ticker-prog-track">
                            <div
                              style={{
                                height: "100%",
                                width: `${progress}%`,
                                background: c.color,
                                borderRadius: "2px",
                                transition: "width 0.1s linear",
                              }}
                            />
                          </div>
                        </motion.div>
                      );
                    })()}
                  </AnimatePresence>
                </div>

                <div className="f-ticker-bar">
                  {tickerFeatures.map((_, i) => (
                    <button
                      key={i}
                      className={`f-ticker-dot${i === tickerIndex ? " active" : ""}`}
                      onClick={() => goTo(i)}
                    />
                  ))}
                  <span className="f-ticker-count">{tickerIndex + 1} / {tickerFeatures.length}</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* ── Detail cards ── */}
          <div ref={cardsRef as React.RefObject<HTMLDivElement>}>
            <motion.div
              className="f-detail-header"
              initial={{ opacity: 0, y: 18 }}
              animate={isCardsVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5 }}
            >
              <h2 className="f-heading">
                The Globally Trusted{" "}
                <span className="f-heading-grad">Meeting Platform</span>
              </h2>
              <p className="f-sub" style={{ fontSize: "0.92rem" }}>
                Built for growing enterprises that can't afford to miss a detail.
              </p>
            </motion.div>

            <div className="f-detail-grid">
              {detailCards.map((card, i) => {
                const Icon = card.icon;
                return (
                  <motion.div
                    key={i}
                    className="f-detail-card"
                    style={{
                      background: card.bg,
                      border: `1.5px solid ${card.border}`,
                      height: "100%",
                      boxSizing: "border-box",
                    }}
                    initial={{ opacity: 0, y: 28 }}
                    animate={isCardsVisible ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.45, delay: i * 0.09 }}
                  >
                    <style>{`.f-detail-card:nth-child(${i + 1})::after { background: ${card.border}; }`}</style>

                    <div
                      className="f-detail-icon"
                      style={{ background: card.iconGrad }}
                    >
                      <Icon size={20} color="#fff" />
                    </div>
                    <div className="f-detail-title">{card.title}</div>
                    <div className="f-detail-desc">{card.description}</div>
                    <div style={{ flexGrow: 1 }} />
                    <ul className="f-bullets">
                      {card.bullets.map(b => (
                        <li key={b} className="f-bullet">
                          <span className="f-bullet-dot" style={{ background: card.accent }} />
                          {b}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                );
              })}
            </div>
          </div>

        </div>
      </section>
    </>
  );
}