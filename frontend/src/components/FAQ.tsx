import { useEffect, useRef, useState } from "react";
import { ChevronDown, MessageCircle, ArrowRight, HelpCircle, Lightbulb, Sparkles, Building2, ShieldCheck, type LucideIcon } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export { FAQSection as FAQ };

/* ─── Data ─────────────────────────────────────────────────────────────── */
const faqCategories: {
  name: string;
  icon: LucideIcon;
  color: string;
  bg: string;
  border: string;
  questions: { question: string; answer: string }[];
}[] = [
  {
    name: "General",
    icon: Lightbulb,
    color: "#0EA5E9",
    bg: "#EFF6FF",
    border: "#BAE6FD",
    questions: [
      {
        question: "What is Meethub and how does it work?",
        answer:
          "Meethub is an AI-powered meeting management platform that automatically captures, transcribes, and analyzes your meeting conversations. During a meeting, participant audio is streamed to our backend where it is processed by an advanced speech recognition system. Once the meeting ends, the AI analyzes the transcript and generates an executive summary, key discussion points, and actionable to-do items — all without any manual effort from your team.",
      },
      {
        question: "What languages does Meethub support for transcription?",
        answer:
          "Meethub supports Hinglish (Hindi + English mixed speech) transcription, allowing users to speak naturally in mixed languages during meetings. The system uses an advanced speech recognition system to generate accurate, timestamped transcripts from mixed-language conversations.",
      },
      {
        question: "Who can use Meethub?",
        answer:
          "Meethub supports three account types: Company Accounts (organizations that manage staff, host meetings, and access company-wide meeting history), Client Users (standard users who register and join meetings using a meeting code), and Company Staff (members added under a company account who can create meetings, join sessions, and access their own transcripts, summaries, and recordings).",
      },
      {
        question: "How quickly can I get started with Meethub?",
        answer:
          "Getting started is straightforward. Register for an account, log in to the dashboard, and create your first meeting — you'll receive a unique 6-digit meeting code that participants can use to join instantly. Company accounts can also add staff members and manage team meetings from a centralized dashboard.",
      },
    ],
  },
  {
    name: "Features",
    icon: Sparkles,
    color: "#6366F1",
    bg: "#F5F3FF",
    border: "#DDD6FE",
    questions: [
      {
        question: "What does Meethub generate after a meeting ends?",
        answer:
          "After every meeting, Meethub automatically provides four useful outputs: (1) a brief summary for a quick overview, (2) key discussion points highlighting important decisions and outcomes, (3) action items and to-do tasks based on what was discussed (e.g., 'John will handle this'), and (4) a meeting audio recording safely stored online.",
      },
      {
        question: "Does Meethub support real-time transcription during meetings?",
        answer:
          "Yes. Meethub captures participant audio in real time and converts it into live text during the meeting. The transcripts are instantly shared with all participants, so everyone can easily follow along with what’s being said.",
      },
      {
        question: "How are meeting recordings stored?",
        answer:
          "Meeting audio recordings are securely stored online. Audio is recorded during the meeting and saved once the meeting ends. Each recording is linked to its meeting for easy access. You can view, play, or delete recordings anytime from the dashboard.",
      },
      {
        question: "Can I export or download meeting data?",
        // FIX: Previous answer overstated clipboard (copying "content"). Docs say clipboard
        //      copies the meeting code specifically. Also clarified PDF-only export (no DOCX).
        answer:
          "Yes. Meethub includes an export feature that lets you generate a PDF meeting report containing the summary, key points, action items, participants, and full transcript — with the option to select which sections to include. You can also copy the meeting code to your clipboard for easy sharing. Audio recordings can be downloaded directly from the dashboard.",
      },
    ],
  },
  {
    name: "Company & Teams",
    icon: Building2,
    color: "#059669",
    bg: "#ECFDF5",
    border: "#A7F3D0",
    questions: [
      {
        question: "How does the company account work?",
        answer:
          "A company account is designed for organizations that run internal meetings. Once registered, a company admin can add multiple staff members under the same account, manage the entire team's meeting history, and control access permissions for each staff member. All meetings hosted by the company and its staff are accessible from a centralized dashboard.",
      },
      {
        question: "Can a company admin block or remove staff members?",
        answer:
          "Yes. Company admins have full control over staff management. They can add staff members, remove them using a soft-delete strategy (preserving historical data), block staff from accessing the platform, and unblock them when needed. Role-based access control ensures staff members only see and access what they are permitted to.",
      },
      {
        question: "What is the difference between a Client User and Company Staff?",
        answer:
          "Client Users are standard individuals who register independently — they only need to sign up and log in to join meetings using a meeting code. Company Staff are users added and managed by a company admin under a company account. Staff members can create meetings, access their own transcripts, summaries, and recordings within the company's environment.",
      },
    ],
  },
  {
    name: "Security",
    icon: ShieldCheck,
    color: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
    questions: [
      {
        question: "What technology stack does Meethub use?",
        answer:
          "Meethub is built on a modern stack: the frontend uses React with TypeScript (Vite + Tailwind CSS), the backend is powered by FastAPI (Python), real-time communication runs over WebSockets, speech-to-text is handled by the Whisper model (Oriserve/Whisper-Hindi2Hinglish-Apex), AI analysis is performed via Perplexity AI, the database is PostgreSQL, and media storage uses Cloudinary.",
      },
      {
        question: "How does Meethub handle authentication and security?",
        answer:
          "Meethub uses JWT (JSON Web Token) authentication for all users. Passwords are securely hashed using bcrypt via the Passlib library. The platform enforces role-based access control through middleware layers (user, company, and admin), applies CORS policies for secure cross-origin communication, and uses rate limiting and input validation to protect against abuse.",
      },
      {
        question: "How does Meethub ensure WebSocket connections are secure?",
        answer:
          "WebSocket connections in Meethub are authenticated before a participant can join a meeting room. The system validates the connection origin and user identity at the point of connection and enforces meeting-level access control. Unauthorized connections are rejected. A host grace period logic is also in place — if the host disconnects, the meeting stays active for 30 seconds to allow reconnection before another participant is promoted to host.",
      },
      {
        question: "What is Meethub's approach to data and soft deletes?",
        answer:
          "Meethub uses a soft delete strategy for sensitive records like staff accounts. Rather than permanently deleting records from the database, they are marked as deleted using the is_deleted flag and deactivated via is_active. This preserves historical meeting data, transcripts, and audit trails while removing active access — ensuring data integrity and supporting future analytics or compliance needs.",
      },
    ],
  },
];

/* ─── Accordion Item ─────────────────────────────────────────────────── */
function AccordionItem({
  item,
  index,
  isOpen,
  onToggle,
  accentColor,
}: {
  item: { question: string; answer: string };
  index: number;
  isOpen: boolean;
  onToggle: () => void;
  accentColor: string;
}) {
  const answerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = answerRef.current;
    if (!el) return;
    if (isOpen) {
      gsap.fromTo(el,
        { height: 0, opacity: 0 },
        { height: "auto", opacity: 1, duration: 0.35, ease: "power3.out" }
      );
    } else {
      gsap.to(el, { height: 0, opacity: 0, duration: 0.28, ease: "power3.in" });
    }
  }, [isOpen]);

  return (
    <div
      className="faq-item"
      style={isOpen ? { borderColor: accentColor, boxShadow: `0 4px 24px ${accentColor}18` } : {}}
    >
      <button className="faq-question" onClick={onToggle} aria-expanded={isOpen}>
        <div className="faq-q-left">
          <span
            className="faq-q-num"
            style={isOpen ? { background: accentColor, color: "#fff" } : {}}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="faq-q-text" style={isOpen ? { color: "#0f172a" } : {}}>
            {item.question}
          </span>
        </div>
        <ChevronDown
          className="faq-chevron"
          style={{
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            color: isOpen ? accentColor : "#94a3b8",
          }}
        />
      </button>
      <div ref={answerRef} className="faq-answer-wrap" style={{ height: 0, overflow: "hidden", opacity: 0 }}>
        <p className="faq-answer">{item.answer}</p>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────── */
export function FAQSection({ onNavigateToContact }: { onNavigateToContact?: () => void }) {
  const [activeCategory, setActiveCategory] = useState(0);
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);

  const sectionRef  = useRef<HTMLElement>(null);
  const headerRef   = useRef<HTMLDivElement>(null);
  const tabsRef     = useRef<HTMLDivElement>(null);
  const listRef     = useRef<HTMLDivElement>(null);
  const ctaRef      = useRef<HTMLDivElement>(null);

  const activeCat = faqCategories[activeCategory];

  /* ── GSAP ScrollTrigger ── */
  useEffect(() => {
    const ctx = gsap.context(() => {

      /* 1. Header reveal */
      gsap.fromTo(headerRef.current,
        { opacity: 0, y: 44 },
        {
          opacity: 1, y: 0, duration: 0.8, ease: "power3.out",
          scrollTrigger: {
            trigger: headerRef.current,
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );

      /* 2. Tabs slide up */
      gsap.fromTo(tabsRef.current,
        { opacity: 0, y: 28 },
        {
          opacity: 1, y: 0, duration: 0.6, ease: "power3.out",
          scrollTrigger: {
            trigger: tabsRef.current,
            start: "top 88%",
            toggleActions: "play none none reverse",
          },
        }
      );

      /* 3. FAQ items stagger */
      gsap.fromTo(".faq-item",
        { opacity: 0, y: 24, x: -12 },
        {
          opacity: 1, y: 0, x: 0,
          duration: 0.5, ease: "power3.out",
          stagger: { amount: 0.4 },
          scrollTrigger: {
            trigger: listRef.current,
            start: "top 82%",
            toggleActions: "play none none reverse",
          },
        }
      );

      /* 4. CTA banner */
      gsap.fromTo(ctaRef.current,
        { opacity: 0, scale: 0.96, y: 20 },
        {
          opacity: 1, scale: 1, y: 0,
          duration: 0.65, ease: "back.out(1.3)",
          scrollTrigger: {
            trigger: ctaRef.current,
            start: "top 90%",
            toggleActions: "play none none reverse",
          },
        }
      );

      /* 5. Decorative blobs parallax */
      gsap.to(".faq-blob-1", {
        y: -50, ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top bottom", end: "bottom top", scrub: 1.2 },
      });
      gsap.to(".faq-blob-2", {
        y: 40, ease: "none",
        scrollTrigger: { trigger: sectionRef.current, start: "top bottom", end: "bottom top", scrub: 1.5 },
      });

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  /* Re-animate list when category changes */
  useEffect(() => {
    if (!listRef.current) return;
    gsap.fromTo(".faq-item",
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.38, ease: "power2.out", stagger: 0.07 }
    );
  }, [activeCategory]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=DM+Sans:wght@400;500;600&display=swap');

        .faq-wrap {
          font-family: 'DM Sans', sans-serif;
          background: linear-gradient(180deg, #ffffff 0%, #f0f6ff 50%, #faf5ff 100%);
          padding: 96px 0 80px;
          position: relative;
          overflow: hidden;
        }

        /* top border */
        .faq-wrap::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 4px;
          background: linear-gradient(90deg, #0EA5E9, #6366F1, #A855F7, #059669);
        }

        /* subtle grid */
        .faq-wrap::after {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px);
          background-size: 56px 56px;
          pointer-events: none;
          z-index: 0;
        }

        /* decorative blobs */
        .faq-blob-1 {
          position: absolute;
          top: -80px; right: -100px;
          width: 380px; height: 380px;
          background: radial-gradient(circle, rgba(14,165,233,0.12) 0%, transparent 70%);
          border-radius: 50%;
          filter: blur(48px);
          pointer-events: none;
          z-index: 0;
        }
        .faq-blob-2 {
          position: absolute;
          bottom: -80px; left: -80px;
          width: 320px; height: 320px;
          background: radial-gradient(circle, rgba(99,102,241,0.10) 0%, transparent 70%);
          border-radius: 50%;
          filter: blur(48px);
          pointer-events: none;
          z-index: 0;
        }

        .faq-inner {
          max-width: 900px;
          margin: 0 auto;
          padding: 0 40px;
          position: relative;
          z-index: 1;
        }

        /* ── Header ── */
        .faq-header {
          text-align: center;
          margin-bottom: 40px;
          opacity: 0; /* GSAP */
        }

        .faq-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: rgba(14,165,233,0.08);
          border: 1px solid rgba(14,165,233,0.25);
          border-radius: 100px;
          padding: 5px 16px;
          font-size: 0.7rem;
          font-weight: 700;
          color: #0EA5E9;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 18px;
          font-family: 'Sora', sans-serif;
        }

        .faq-title {
          font-family: 'Sora', sans-serif;
          font-size: clamp(2rem, 4vw, 2.8rem);
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.03em;
          line-height: 1.1;
          margin: 0 0 12px 0;
        }

        .faq-title-grad {
          background: linear-gradient(90deg, #0EA5E9, #6366F1);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .faq-subtitle {
          font-size: 0.95rem;
          color: #64748b;
          line-height: 1.7;
          margin: 0;
          max-width: 480px;
          margin: 0 auto;
        }

        /* ── Category Tabs ── */
        .faq-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          margin-bottom: 32px;
          opacity: 0; /* GSAP */
        }

        .faq-tab {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 9px 20px;
          border-radius: 100px;
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          border: 1.5px solid #e2e8f0;
          background: rgba(255,255,255,0.8);
          backdrop-filter: blur(8px);
          color: #475569;
          font-family: 'DM Sans', sans-serif;
          transition: all 0.2s ease;
          box-shadow: 0 1px 4px rgba(0,0,0,0.04);
        }

        .faq-tab:hover {
          border-color: #0ea5e9;
          color: #0ea5e9;
          background: rgba(255,255,255,0.95);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(14,165,233,0.12);
        }

        .faq-tab.active {
          background: linear-gradient(135deg, #0EA5E9, #6366F1);
          border-color: transparent;
          color: #fff;
          font-weight: 700;
          box-shadow: 0 6px 20px rgba(14,165,233,0.28);
          transform: translateY(-1px);
        }


        .faq-category-label {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
          padding: 8px 16px;
          background: var(--cat-bg);
          border: 1.5px solid var(--cat-border);
          border-radius: 10px;
          width: fit-content;
        }
        .faq-category-label-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          background: var(--cat-color);
          box-shadow: 0 0 6px var(--cat-color);
        }
        .faq-category-label-text {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--cat-color);
          letter-spacing: 0.06em;
          text-transform: uppercase;
          font-family: 'Sora', sans-serif;
        }

        /* ── FAQ List ── */
        .faq-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .faq-item {
          background: rgba(255,255,255,0.85);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-radius: 16px;
          border: 1.5px solid #e2e8f0;
          overflow: hidden;
          transition: border-color 0.22s ease, box-shadow 0.22s ease, transform 0.18s ease;
          opacity: 0; /* GSAP */
        }

        .faq-item:hover {
          border-color: #c7d2fe;
          transform: translateX(3px);
          box-shadow: 0 4px 16px rgba(0,0,0,0.05);
        }

        .faq-question {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 18px 22px;
          background: transparent;
          border: none;
          cursor: pointer;
          text-align: left;
          font-family: 'DM Sans', sans-serif;
          transition: background 0.15s ease;
        }

        .faq-question:hover { background: rgba(248,250,252,0.8); }

        .faq-q-left {
          display: flex;
          align-items: flex-start;
          gap: 14px;
        }

        .faq-q-num {
          width: 28px; height: 28px;
          border-radius: 8px;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.7rem;
          font-weight: 800;
          color: #94a3b8;
          flex-shrink: 0;
          transition: background 0.22s, color 0.22s;
          font-family: 'Sora', sans-serif;
          margin-top: 1px;
        }

        .faq-q-text {
          font-size: 0.9rem;
          font-weight: 600;
          color: #334155;
          line-height: 1.5;
          transition: color 0.2s;
        }

        .faq-chevron {
          width: 18px; height: 18px;
          flex-shrink: 0;
          transition: transform 0.28s ease, color 0.2s;
        }

        .faq-answer-wrap { overflow: hidden; }

        .faq-answer {
          padding: 0 22px 18px 64px;
          font-size: 0.875rem;
          color: #64748b;
          line-height: 1.75;
          font-weight: 400;
          margin: 0;
        }

        /* ── CTA Banner ── */
        .faq-cta {
          margin-top: 44px;
          border-radius: 20px;
          padding: 32px 36px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: wrap;
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%);
          border: 1px solid rgba(99,102,241,0.3);
          box-shadow: 0 20px 60px rgba(0,0,0,0.15);
          opacity: 0; /* GSAP */
        }

        /* mesh overlay */
        .faq-cta::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.06) 1px, transparent 1px);
          background-size: 32px 32px;
          pointer-events: none;
        }

        /* glow orbs */
        .faq-cta::after {
          content: '';
          position: absolute;
          top: -40px; right: -40px;
          width: 200px; height: 200px;
          background: radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%);
          border-radius: 50%;
          pointer-events: none;
        }

        .faq-cta-left {
          display: flex;
          align-items: center;
          gap: 16px;
          position: relative;
          z-index: 1;
        }

        .faq-cta-icon {
          width: 50px; height: 50px;
          border-radius: 14px;
          background: linear-gradient(135deg, #6366F1, #0EA5E9);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 8px 24px rgba(99,102,241,0.4);
        }

        .faq-cta-title {
          font-family: 'Sora', sans-serif;
          font-size: 1rem;
          font-weight: 700;
          color: #fff;
          margin: 0 0 4px 0;
          letter-spacing: -0.01em;
        }

        .faq-cta-desc {
          font-size: 0.82rem;
          color: rgba(255,255,255,0.6);
          margin: 0;
          line-height: 1.5;
        }

        .faq-cta-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          background: linear-gradient(135deg, #0EA5E9, #6366F1);
          color: #fff;
          border-radius: 12px;
          font-size: 0.875rem;
          font-weight: 700;
          border: none;
          cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          transition: transform 0.18s ease, box-shadow 0.18s ease;
          white-space: nowrap;
          position: relative;
          z-index: 1;
          box-shadow: 0 6px 20px rgba(14,165,233,0.3);
        }

        .faq-cta-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 32px rgba(14,165,233,0.45);
        }

        .faq-cta-btn:active { transform: translateY(0); }

        /* ── Stats row ── */
        .faq-stats {
          display: flex;
          gap: 28px;
          justify-content: center;
          margin-bottom: 48px;
          flex-wrap: wrap;
        }

        .faq-stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .faq-stat-num {
          font-family: 'Sora', sans-serif;
          font-size: 1.4rem;
          font-weight: 800;
          color: #0f172a;
          letter-spacing: -0.03em;
          background: linear-gradient(90deg, #0EA5E9, #6366F1);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .faq-stat-label {
          font-size: 0.72rem;
          color: #94a3b8;
          font-weight: 500;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .faq-stat-divider {
          width: 1px;
          height: 36px;
          background: #e2e8f0;
          align-self: center;
        }

        /* ── Responsive ── */
        @media (max-width: 640px) {
          .faq-inner { padding: 0 20px; }
          .faq-wrap { padding: 60px 0 56px; }
          .faq-answer { padding: 0 18px 16px 52px; }
          .faq-cta { padding: 24px 22px; flex-direction: column; align-items: flex-start; }
          .faq-cta-btn { width: 100%; justify-content: center; }
          .faq-stats { gap: 16px; }
        }
      `}</style>

      <section ref={sectionRef} id="faq" className="faq-wrap">
        <div className="faq-blob-1" />
        <div className="faq-blob-2" />

        <div className="faq-inner">

          {/* ── Header ── */}
          <div ref={headerRef} className="faq-header">
            <div className="faq-eyebrow">
              <HelpCircle size={11} />
              FAQ
            </div>
            <h2 className="faq-title">
              Frequently Asked{" "}
              <span className="faq-title-grad">Questions</span>
            </h2>
            <p className="faq-subtitle">
              Everything you need to know about Meethub. Can't find an answer? Our team is here to help.
            </p>
          </div>

          {/* ── Tabs ── */}
          <div ref={tabsRef} className="faq-tabs">
            {faqCategories.map((cat, i) => (
              <button
                key={i}
                className={`faq-tab${activeCategory === i ? " active" : ""}`}
                onClick={() => { setActiveCategory(i); setOpenQuestion(null); }}
              >
                <cat.icon size={14} strokeWidth={2.2} />
                {cat.name}
              </button>
            ))}
          </div>

          {/* ── Category accent label ── */}
          <div
            className="faq-category-label"
            style={{
              "--cat-color": activeCat.color,
              "--cat-bg": activeCat.bg,
              "--cat-border": activeCat.border,
            } as React.CSSProperties}
          >
            <span className="faq-category-label-dot" />
            <span className="faq-category-label-text">
              {activeCat.name} — {activeCat.questions.length} questions
            </span>
          </div>

          {/* ── Accordion list ── */}
          <div ref={listRef} className="faq-list">
            {activeCat.questions.map((item, i) => (
              <AccordionItem
                key={`${activeCategory}-${i}`}
                item={item}
                index={i}
                isOpen={openQuestion === i}
                onToggle={() => setOpenQuestion(openQuestion === i ? null : i)}
                accentColor={activeCat.color}
              />
            ))}
          </div>

          {/* ── CTA Banner ── */}
          <div ref={ctaRef} className="faq-cta">
            <div className="faq-cta-left">
              <div className="faq-cta-icon">
                <MessageCircle size={22} color="#fff" strokeWidth={2} />
              </div>
              <div>
                <p className="faq-cta-title">Still have questions?</p>
                <p className="faq-cta-desc">
                  Our team is here to help. We'll get back to you within 24 hours.
                </p>
              </div>
            </div>
            <button className="faq-cta-btn" onClick={onNavigateToContact}>
              Contact Support
              <ArrowRight size={15} />
            </button>
          </div>

        </div>
      </section>
    </>
  );
}

export default FAQSection;