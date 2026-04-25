import { useEffect, useState } from "react";

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  // Phase control
  // 0 = logo hidden (initial)
  // 1 = logo+name appear in center (fade + scale in)
  // 2 = pulse / glow effect
  // 3 = fly to header top-left, shrink to header size
  // 4 = done → call onComplete
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    // Phase 0 → 1: brief pause then appear
    const t1 = setTimeout(() => setPhase(1), 120);
    // Phase 1 → 2: after appear animation (~700ms) → glow
    const t2 = setTimeout(() => setPhase(2), 900);
    // Phase 2 → 3: hold glow, then fly away
    const t3 = setTimeout(() => setPhase(3), 2000);
    // Phase 3 → 4: fly animation takes ~800ms
    const t4 = setTimeout(() => setPhase(4), 2900);
    // Call parent slightly after so header is ready
    const t5 = setTimeout(() => onComplete(), 3100);

    return () => { [t1,t2,t3,t4,t5].forEach(clearTimeout); };
  }, [onComplete]);

  // Don't render once done
  if (phase === 4) return null;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800&display=swap');

        /* ── Full-screen backdrop ── */
        .splash-backdrop {
          position: fixed;
          inset: 0;
          z-index: 9999;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: all;

          /* Fade the whole backdrop out as logo flies away */
          transition: opacity 0.55s ease 0.3s, background 0.5s ease;
        }
        .splash-backdrop.flying {
          opacity: 0;
          pointer-events: none;
        }

        /* ── The logo+name wrapper — starts centered ── */
        .splash-logo-wrap {
          display: flex;
          align-items: center;
          gap: 12px;

          /* Start invisible + scaled down */
          opacity: 0;
          transform: scale(0.55) translateY(20px);
          transition:
            opacity   0.55s cubic-bezier(0.34, 1.56, 0.64, 1),
            transform 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
          will-change: transform, opacity;
        }

        /* Phase 1: appear */
        .splash-logo-wrap.appear {
          opacity: 1;
          transform: scale(1) translateY(0);
        }

        /* Phase 2: glow pulse */
        .splash-logo-wrap.glow {
          opacity: 1;
          transform: scale(1) translateY(0);
          animation: splash-pulse 0.7s ease-in-out 2 alternate;
        }

        /* Phase 3: fly to top-left header position
           Target: top ~9px, left ~24px, scale down to ~38px logo */
        .splash-logo-wrap.fly {
          position: fixed !important;
          /*
            The header logo sits roughly at:
              top: 50% of nav-bar (nav is ~66px tall) → ~33px from top of page
              left: 24px (nav padding)
            We start from center (transform-origin: center center on the fixed wrap)
            and translate to that corner.

            We use a large negative translate to pull it to top-left.
            The exact values depend on viewport; we approximate with vw/vh.
          */
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) scale(1);
          transition: none;
          animation: splash-fly 0.72s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        @keyframes splash-pulse {
          0%   { transform: scale(1);    filter: drop-shadow(0 0 0px rgba(0,188,212,0)); }
          100% { transform: scale(1.06); filter: drop-shadow(0 0 28px rgba(0,188,212,0.55)); }
        }

        @keyframes splash-fly {
          0% {
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) scale(1);
            opacity: 1;
          }
          85% {
            opacity: 0.92;
          }
          100% {
            /* Approximately land on header: 33px from top, logo starts at ~24px left.
               Adjust translate so the element lands at top-left.
               We shift left by (50vw - 43px) and up by (50vh - 33px) */
            top: 50%;
            left: 50%;
            transform: translate(
              calc(-50vw + 43px),
              calc(-50vh + 33px)
            ) scale(0.52);
            opacity: 0;
          }
        }

        /* ── Logo image ── */
        .splash-img {
          width: 72px;
          height: 72px;
          border-radius: 16px;
          object-fit: contain;
          box-shadow: 0 8px 32px rgba(0,51,102,0.18);
          transition: box-shadow 0.4s;
        }
        .glow .splash-img {
          box-shadow: 0 0 0 4px rgba(0,188,212,0.18), 0 8px 40px rgba(0,188,212,0.35);
        }

        /* ── Brand name ── */
        .splash-name {
          font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
          font-size: 52px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #003366;
          line-height: 1;
          transition: color 0.3s, text-shadow 0.4s;
        }
        .glow .splash-name {
          color: #003366;
          text-shadow: 0 0 32px rgba(0,188,212,0.4);
        }

        /* ── Tagline that fades in then fades out ── */
        .splash-tagline {
          position: absolute;
          bottom: calc(50% - 90px);
          left: 50%;
          transform: translateX(-50%);
          font-family: system-ui, sans-serif;
          font-size: 15px;
          font-weight: 500;
          color: #64748b;
          letter-spacing: 0.04em;
          white-space: nowrap;
          opacity: 0;
          transition: opacity 0.5s ease;
        }
        .splash-tagline.visible {
          opacity: 1;
        }
        .splash-tagline.hidden {
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        /* ── Ring ripple decorations ── */
        .splash-ring {
          position: absolute;
          border-radius: 50%;
          border: 1.5px solid rgba(0,188,212,0.15);
          pointer-events: none;
          animation: ring-expand 2.5s ease-out infinite;
        }
        .splash-ring:nth-child(1) { width: 220px; height: 220px; animation-delay: 0s; }
        .splash-ring:nth-child(2) { width: 340px; height: 340px; animation-delay: 0.5s; }
        .splash-ring:nth-child(3) { width: 480px; height: 480px; animation-delay: 1s; }

        @keyframes ring-expand {
          0%   { opacity: 0.6; transform: scale(0.9); }
          100% { opacity: 0;   transform: scale(1.1); }
        }
      `}</style>

      {/* Backdrop */}
      <div className={`splash-backdrop${phase === 3 ? " flying" : ""}`}>

        {/* Decorative rings (visible during glow phase) */}
        {phase >= 2 && phase < 3 && (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
            <div className="splash-ring" />
            <div className="splash-ring" />
            <div className="splash-ring" />
          </div>
        )}

        {/* Tagline */}
        <div className={`splash-tagline${phase >= 1 && phase < 3 ? " visible" : " hidden"}`}>
          Smarter meetings, instantly transcribed
        </div> 

        {/* Logo + Name */}
        <div
          className={`splash-logo-wrap${
            phase === 1 ? " appear"
            : phase === 2 ? " appear glow"
            : phase === 3 ? " fly"
            : ""
          }`}
          style={phase === 3 ? { position: "fixed", top: "50%", left: "50%" } : {}}
        >
          <img
            className="splash-img"
            src="https://averlonworld.com/wp-content/uploads/2025/12/image-1-3.png"
            alt="MeetHub"
          />
          <span className="splash-name">MeetHub</span>
        </div>
      </div>
    </>
  );
}