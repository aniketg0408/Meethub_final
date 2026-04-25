import { useEffect, useRef } from "react";
import meetingImage from "../assets/meethub_herosection.png";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  onGetDemoClick: () => void;
  animationReady?: boolean;
}

export function Hero({ onGetDemoClick, animationReady = true }: HeroProps) {
  const rootRef    = useRef<HTMLDivElement>(null);
  const pillRef    = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subRef     = useRef<HTMLParagraphElement>(null);
  const ctaRef     = useRef<HTMLDivElement>(null);
  const imageRef   = useRef<HTMLDivElement>(null);
  const blob1Ref   = useRef<HTMLDivElement>(null);
  const blob2Ref   = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!animationReady) return;

    const ctx = gsap.context(() => {
      /* ── 1. Entry stagger (no scroll needed) ─────────────────────── */
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.fromTo(pillRef.current,
        { opacity: 0, y: -20 },
        { opacity: 1, y: 0, duration: 0.6 }
      )
      .fromTo(headingRef.current,
        { opacity: 0, y: 40, clipPath: "inset(0 0 100% 0)" },
        { opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)", duration: 0.75 },
        "-=0.3"
      )
      .fromTo(subRef.current,
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.55 },
        "-=0.45"
      )
      .fromTo(ctaRef.current,
        { opacity: 0, y: 16, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45 },
        "-=0.3"
      )
      .fromTo(imageRef.current,
        { opacity: 0, x: 60, rotateY: 8 },
        { opacity: 1, x: 0, rotateY: 0, duration: 0.8 },
        "-=0.65"
      );

      /* ── 2. Parallax on scroll ─────────────────────────────────────── */
      gsap.to(imageRef.current, {
        yPercent: -12,
        ease: "none",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      gsap.to(".hero-left", {
        yPercent: -6,
        ease: "none",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      gsap.to(blob1Ref.current, {
        y: 80,
        x: -40,
        ease: "none",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 1.5,
        },
      });

      gsap.to(blob2Ref.current, {
        y: -60,
        x: 30,
        ease: "none",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 1.5,
        },
      });

      /* ── 3. Fade-out as section leaves viewport ──────────────────── */
      gsap.to(".hero-inner", {
        opacity: 0,
        y: -30,
        ease: "power1.in",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "70% top",
          end: "bottom top",
          scrub: true,
        },
      });

    }, rootRef);

    return () => ctx.revert();
  }, [animationReady]);

  return (
    <>
      <style>{`
        .hero-root {
          position: relative;
          width: 100%;
          min-height: 100vh;
          background: #f0f6ff;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          perspective: 1000px;
        }
        .hero-accent-bar {
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 4px;
          background: linear-gradient(90deg, #0EA5E9, #6366F1, #A855F7);
          z-index: 10;
        }
        .hero-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.06) 1px, transparent 1px);
          background-size: 60px 60px;
          z-index: 0;
          pointer-events: none;
        }
        .hero-blob {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          z-index: 0;
        }
        .hero-blob-1 {
          top: -100px; right: -60px;
          width: 420px; height: 420px;
          background: radial-gradient(circle, rgba(99,102,241,0.16) 0%, rgba(14,165,233,0.08) 60%, transparent 100%);
          filter: blur(60px);
          animation: blobFloat1 20s linear infinite;
        }
        .hero-blob-2 {
          bottom: -100px; left: -60px;
          width: 420px; height: 420px;
          background: radial-gradient(circle, rgba(168,85,247,0.14) 0%, rgba(236,72,153,0.07) 60%, transparent 100%);
          filter: blur(60px);
          animation: blobFloat2 25s linear infinite;
        }
        .hero-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 16px;
          background: rgba(255,255,255,0.82);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(99,102,241,0.2);
          border-radius: 100px;
          box-shadow: 0 2px 12px rgba(99,102,241,0.08);
          width: fit-content;
          max-width: 100%;
          opacity: 0;
        }
        .hero-pill-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          background: #10B981;
          box-shadow: 0 0 6px #10B981;
          flex-shrink: 0;
        }
        .hero-pill-text {
          color: #4338ca;
          font-weight: 600;
          font-size: 0.82rem;
          line-height: 1.5;
        }
        .hero-inner {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 48px;
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .hero-banner {
          padding-top: 100px;
          padding-bottom: 40px;
          display: flex;
          justify-content: center;
        }
        .hero-grid-layout {
          flex: 1;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 64px;
          align-items: center;
          padding-bottom: 80px;
        }
        .hero-left {
          display: flex;
          flex-direction: column;
          gap: 28px;
        }
        .hero-heading {
          font-size: clamp(38px, 3.6vw, 58px);
          font-weight: 800;
          line-height: 1.1;
          letter-spacing: -0.03em;
          color: #0f172a;
          margin: 0;
          opacity: 0;
          overflow: hidden;
        }
        .hero-heading-gradient {
          background: linear-gradient(90deg, #0EA5E9, #6366F1);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .hero-sub {
          font-size: 1rem;
          line-height: 1.75;
          color: #64748b;
          max-width: 460px;
          margin: 0;
          opacity: 0;
        }
        .hero-cta-wrap { opacity: 0; }
        .hero-cta {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 14px 32px;
          background: linear-gradient(135deg, #0EA5E9, #6366F1);
          color: #fff;
          border: none;
          border-radius: 12px;
          font-weight: 700;
          font-size: 1rem;
          cursor: pointer;
          box-shadow: 0 8px 28px rgba(99,102,241,0.28);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          width: fit-content;
        }
        .hero-cta:hover {
          transform: translateY(-2px);
          box-shadow: 0 14px 36px rgba(99,102,241,0.4);
        }
        .hero-image-wrap {
          border-radius: 18px;
          overflow: hidden;
          border: 1px solid rgba(99,102,241,0.15);
          box-shadow: 0 24px 64px rgba(99,102,241,0.14);
          aspect-ratio: 16 / 11;
          width: 100%;
          opacity: 0;
          will-change: transform;
        }
        .hero-image-wrap img {
          width: 100%; height: 100%;
          object-fit: cover;
          display: block;
        }
        @media (max-width: 1023px) {
          .hero-inner { padding: 0 28px; }
          .hero-grid-layout { grid-template-columns: 1fr; gap: 36px; padding-bottom: 60px; }
          .hero-left { align-items: center; text-align: center; }
          .hero-sub { max-width: 520px; }
          .hero-image-wrap { aspect-ratio: 16 / 9; max-width: 600px; margin: 0 auto; }
          .hero-heading { font-size: clamp(32px, 5.5vw, 46px); }
        }
        @media (max-width: 639px) {
          .hero-inner { padding: 0 18px; }
          .hero-banner { padding-top: 76px; padding-bottom: 24px; justify-content: center; }
          .hero-pill { width: 100%; justify-content: center; text-align: center; }
          .hero-grid-layout { grid-template-columns: 1fr; gap: 28px; padding-bottom: 48px; }
          .hero-left { align-items: center; text-align: center; }
          .hero-sub { font-size: 0.93rem; max-width: 100%; }
          .hero-cta { width: 100%; justify-content: center; padding: 14px 20px; }
          .hero-image-wrap { aspect-ratio: 4 / 3; border-radius: 14px; }
          .hero-heading { font-size: clamp(28px, 8vw, 38px); }
          .hero-grid { background-size: 36px 36px; }
          .hero-blob-1, .hero-blob-2 { width: 240px; height: 240px; filter: blur(40px); }
        }
        @keyframes blobFloat1 {
          0%   { transform: scale(1)   rotate(0deg); }
          50%  { transform: scale(1.2) rotate(90deg); }
          100% { transform: scale(1)   rotate(0deg); }
        }
        @keyframes blobFloat2 {
          0%   { transform: scale(1)   rotate(0deg); }
          50%  { transform: scale(1.3) rotate(-90deg); }
          100% { transform: scale(1)   rotate(0deg); }
        }
      `}</style>

      <div ref={rootRef} className="hero-root">
        <div className="hero-accent-bar" />
        <div className="hero-grid" />
        <div ref={blob1Ref} className="hero-blob hero-blob-1" />
        <div ref={blob2Ref} className="hero-blob hero-blob-2" />

        <section id="home" className="hero-inner">
          <div className="hero-banner">
            {/* FIX: Updated pill text to reflect actual product description from docs */}
            <div ref={pillRef} className="hero-pill">
              <span className="hero-pill-dot" />
              <span className="hero-pill-text">
                AI-Powered Meeting Transcription, Summaries & Insights — Trusted by SMEs &amp; Enterprises
              </span>
            </div>
          </div>

          <div className="hero-grid-layout">
            <div className="hero-left">
              <h1 ref={headingRef} className="hero-heading">
                <span className="hero-heading-gradient">Smarter</span>{" "}
                Meeting Transcription
                <br />
                for Growing Businesses
              </h1>

              {/* FIX: Removed "Faster-Whisper" — docs use Whisper (Oriserve/Hindi2Hinglish-Apex).
                        Updated subtitle to match documented capabilities accurately. */}
              <p ref={subRef} className="hero-sub">
                Automatically record your meetings, turn conversations into text, and understand what was discussed. Meethub gives you easy-to-read Hinglish notes, summaries, important points, and action items right after your meeting ends.
              </p>

              <div ref={ctaRef} className="hero-cta-wrap">
                <button className="hero-cta" onClick={onGetDemoClick}>
                  Get a Demo
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            <div ref={imageRef} className="hero-image-wrap">
              <img src={meetingImage} alt="Team on a video call" />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}