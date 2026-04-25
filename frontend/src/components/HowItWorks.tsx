import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mic2, Play, FileText, Download } from "lucide-react";
import Image from "../assets/meethub_steps_final.png";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const steps = [
  {
    icon: Play,
    title: "Sign In & Create Meeting",
    // FIX: Step 1 previously said "Enter your name and optional meeting title" implying
    //      no login was needed. Docs require authentication to create a meeting.
    //      Updated to reflect that login is required before creating a meeting.
    description:
      "Log in to your account, then create a meeting from the dashboard. A unique 6-digit meeting code is generated — share it with participants to join.",
    step: "01",
    accent: "#0891B2",
    bg: "#ECFEFF",
    border: "#A5F3FC",
    iconBg: "linear-gradient(135deg, #22D3EE, #0891B2)",
    dot: "#22D3EE",
  },
  {
    icon: Mic2,
    title: "Start Recording",
    description:
      "Click 'Start Recording' to begin transcribing your meeting in real time. We capture what participants say, convert it into text instantly, and display it live with time markers.",
    step: "02",
    accent: "#9333EA",
    bg: "#FAF5FF",
    border: "#E9D5FF",
    iconBg: "linear-gradient(135deg, #C084FC, #9333EA)",
    dot: "#C084FC",
  },
  {
    icon: FileText,
    title: "Get AI Summary",
    description:
      "End the meeting and receive an AI-generated summary with key discussion points, action items, and a full timestamped transcript — all stored in your dashboard.",
    step: "03",
    accent: "#059669",
    bg: "#ECFDF5",
    border: "#A7F3D0",
    iconBg: "linear-gradient(135deg, #34D399, #059669)",
    dot: "#34D399",
  },
  {
    icon: Download,
    title: "Export & Share",
    // FIX: Export was previously described generically. Docs specify PDF export via jsPDF
    //      and clipboard copy for the meeting code specifically — not general content.
    description:
      "Export your meeting report as a PDF document. Copy the meeting code to clipboard for instant sharing with your team.",
    step: "04",
    accent: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
    iconBg: "linear-gradient(135deg, #FBBF24, #D97706)",
    dot: "#FBBF24",
  },
];

export function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0);

  const sectionRef  = useRef<HTMLElement>(null);
  const headerRef   = useRef<HTMLDivElement>(null);
  const stepsColRef = useRef<HTMLDivElement>(null);
  const imagePanRef = useRef<HTMLDivElement>(null);
  const connectorRef = useRef<HTMLDivElement>(null);

  const active = steps[activeStep];

  useEffect(() => {
    const ctx = gsap.context(() => {

      /* 1. Header fade-up */
      gsap.fromTo(headerRef.current,
        { opacity: 0, y: 40 },
        {
          opacity: 1, y: 0, duration: 0.75, ease: "power3.out",
          scrollTrigger: {
            trigger: headerRef.current,
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      /* 2. Step cards cascade from left with stagger */
      gsap.fromTo(".hiw-step",
        { opacity: 0, x: -50, scale: 0.95 },
        {
          opacity: 1, x: 0, scale: 1,
          duration: 0.55, ease: "back.out(1.2)",
          stagger: { amount: 0.45, from: "start" },
          scrollTrigger: {
            trigger: stepsColRef.current,
            start: "top 78%",
            toggleActions: "play none none reverse",
          },
        }
      );

      /* 3. Image panel — scale up from slightly smaller */
      gsap.fromTo(imagePanRef.current,
        { opacity: 0, scale: 0.92, y: 30 },
        {
          opacity: 1, scale: 1, y: 0,
          duration: 0.8, ease: "power3.out",
          scrollTrigger: {
            trigger: imagePanRef.current,
            start: "top 80%",
            toggleActions: "play none none reverse",
          },
        }
      );

      /* 4. Subtle parallax on image while scrolling */
      gsap.to(imagePanRef.current, {
        yPercent: -6,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
      });

      /* 5. Connector line draw — horizontal scrub across the step numbers */
      if (connectorRef.current) {
        gsap.fromTo(connectorRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "left center",
            ease: "none",
            scrollTrigger: {
              trigger: stepsColRef.current,
              start: "top 75%",
              end: "bottom 60%",
              scrub: 0.8,
            },
          }
        );
      }

      /* 6. Auto-advance active step tied to scroll position inside section */
      steps.forEach((_, i) => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: `${20 + i * 20}% center`,
          onEnter: () => setActiveStep(i),
          onEnterBack: () => setActiveStep(Math.max(0, i - 1)),
        });
      });

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <>
      <style>{`
        .hiw-root {
          padding: 80px 0 64px;
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #f0fdff 0%, #ffffff 50%, #faf5ff 100%);
        }
        .hiw-root::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 4px;
          background: linear-gradient(90deg, #06B6D4, #9333EA, #059669, #D97706);
        }
        .hiw-blob-1 {
          position: absolute;
          top: -120px; right: -120px;
          width: 400px; height: 400px;
          background: radial-gradient(circle, rgba(6,182,212,0.15), transparent 70%);
          border-radius: 50%;
          pointer-events: none;
        }
        .hiw-blob-2 {
          position: absolute;
          bottom: -120px; left: -120px;
          width: 400px; height: 400px;
          background: radial-gradient(circle, rgba(147,51,234,0.10), transparent 70%);
          border-radius: 50%;
          pointer-events: none;
        }
        .hiw-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 40px;
          position: relative;
          z-index: 1;
        }
        .hiw-eyebrow {
          display: inline-flex; align-items: center; gap: 6px;
          background: rgba(6,182,212,0.08);
          border: 1px solid rgba(6,182,212,0.25);
          border-radius: 100px; padding: 4px 14px;
          font-size: 0.72rem; font-weight: 700; color: #0891B2;
          letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 14px;
        }
        .hiw-title {
          font-size: clamp(1.8rem, 3.5vw, 2.6rem);
          font-weight: 800; color: #0F172A;
          letter-spacing: -0.03em; line-height: 1.1; margin-bottom: 12px;
        }
        .hiw-title span {
          background: linear-gradient(90deg, #06B6D4, #818CF8);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .hiw-subtitle {
          font-size: 0.95rem; color: #64748B; line-height: 1.7;
          max-width: 420px; margin: 0 auto;
        }
        .hiw-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 48px;
          align-items: center;
        }

        /* connector line behind step numbers */
        .hiw-connector {
          height: 2px;
          background: linear-gradient(90deg, #06B6D4, #9333EA, #059669, #D97706);
          border-radius: 2px;
          margin: 0 0 16px;
          transform-origin: left center;
        }

        .hiw-step {
          display: flex; align-items: flex-start; gap: 14px;
          padding: 18px 20px; border-radius: 16px;
          border: 1px solid rgba(0,0,0,0.07);
          background: rgba(255,255,255,0.7);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          cursor: pointer;
          transition: all 0.22s ease;
          position: relative; overflow: hidden;
          margin-bottom: 12px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.04);
          opacity: 0; /* GSAP reveals */
        }
        .hiw-step::before {
          content: '';
          position: absolute; top: 0; left: 12px; right: 12px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.9), transparent);
        }
        .hiw-step:last-child { margin-bottom: 0; }
        .hiw-step:hover {
          background: rgba(255,255,255,0.95);
          border-color: rgba(0,0,0,0.12);
          transform: translateX(4px);
          box-shadow: 0 6px 20px rgba(0,0,0,0.07);
        }
        .hiw-step.active {
          background: rgba(255,255,255,0.95);
          border-color: var(--step-border);
          box-shadow: 0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9);
          transform: translateX(6px);
        }
        .hiw-step-icon {
          width: 44px; height: 44px; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; background: var(--step-icon-bg);
          box-shadow: 0 4px 14px rgba(0,0,0,0.15);
          transition: transform 0.2s ease;
        }
        .hiw-step.active .hiw-step-icon { transform: scale(1.08); }
        .hiw-step-num {
          font-size: 1.1rem; font-weight: 800; letter-spacing: -0.04em;
          background: var(--step-icon-bg);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          background-clip: text; line-height: 1; margin-bottom: 3px;
        }
        .hiw-step-title { font-size: 0.88rem; font-weight: 700; color: #0F172A; margin-bottom: 4px; letter-spacing: -0.01em; }
        .hiw-step-desc { font-size: 0.78rem; color: #64748B; line-height: 1.55; }
        .hiw-step.active .hiw-step-desc { color: #475569; }

        .hiw-image-panel {
          border-radius: 20px; overflow: hidden;
          border: 1px solid rgba(0,0,0,0.08);
          background: rgba(255,255,255,0.8);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          box-shadow: 0 16px 48px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.9);
          position: relative;
          opacity: 0; /* GSAP reveals */
          will-change: transform;
        }
        .hiw-image-panel::before {
          content: '';
          position: absolute; top: 0; left: 20px; right: 20px;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.9), transparent);
          z-index: 2;
        }
        .hiw-image-inner { padding: 4px 4px 0; }
        .hiw-image-inner img { width: 100%; height: auto; border-radius: 16px 16px 0 0; display: block; }
        .hiw-image-footer {
          padding: 16px 20px; display: flex; align-items: center; gap: 10px;
          background: rgba(255,255,255,0.6);
        }
        .hiw-image-dot {
          width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
          background: var(--active-dot);
          box-shadow: 0 0 8px var(--active-dot);
          transition: background 0.3s ease;
        }
        .hiw-image-label { font-size: 0.85rem; font-weight: 700; color: #0F172A; letter-spacing: -0.01em; }
        .hiw-image-step { margin-left: auto; font-size: 0.75rem; font-weight: 600; color: #94A3B8; letter-spacing: 0.04em; }

        @media (max-width: 1024px) { .hiw-grid { grid-template-columns: 1fr; gap: 32px; } }
        @media (max-width: 640px) {
          .hiw-container { padding: 0 20px; }
          .hiw-root { padding: 60px 0 48px; }
        }
      `}</style>

      <section ref={sectionRef} id="how-it-works" className="hiw-root">
        <div className="hiw-blob-1" />
        <div className="hiw-blob-2" />

        <div className="hiw-container">
          <div
            ref={headerRef}
            style={{ textAlign: "center", marginBottom: "52px", opacity: 0 }}
          >
            <div className="hiw-eyebrow">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
              How It Works
            </div>
            <h2 className="hiw-title">
              How It <span>Works</span>
            </h2>
            <p className="hiw-subtitle">
              Get started in minutes with our intuitive four-step process. No technical expertise required.
            </p>
          </div>

          <div className="hiw-grid">
            {/* LHS — Steps */}
            <div ref={stepsColRef}>
              {/* Scroll-drawn connector line */}
              <div ref={connectorRef} className="hiw-connector" />

              {steps.map((step, index) => {
                const isActive = activeStep === index;
                const Icon = step.icon;
                return (
                  <div
                    key={step.step}
                    className={`hiw-step${isActive ? " active" : ""}`}
                    style={{
                      "--step-border": step.border,
                      "--step-icon-bg": step.iconBg,
                    } as React.CSSProperties}
                    onClick={() => setActiveStep(index)}
                  >
                    <div className="hiw-step-icon">
                      <Icon size={20} color="white" strokeWidth={2} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="hiw-step-num">{step.step}</div>
                      <div className="hiw-step-title">{step.title}</div>
                      <div className="hiw-step-desc">{step.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* RHS — Image */}
            <div
              ref={imagePanRef}
              className="hiw-image-panel"
              style={{ "--active-dot": active.dot } as React.CSSProperties}
            >
              <div className="hiw-image-inner">
                <img src={Image} alt="MeetHub meeting interface" />
              </div>
              <div className="hiw-image-footer">
                <div className="hiw-image-dot" />
                <span className="hiw-image-label">{active.title}</span>
                <span className="hiw-image-step">Step {activeStep + 1} / {steps.length}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}