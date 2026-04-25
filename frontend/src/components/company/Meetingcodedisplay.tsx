/// <reference types="vite/client" />
/**
 * MeetingCodeDisplay
 * Render OUTSIDE <main>, just before closing root </div> in Company_Dashboard.tsx
 *
 * {activePage === "code-display" && (
 *   <MeetingCodeDisplay
 *     code={generatedCode}
 *     hostName={hostName}
 *     meetingTitle={meetingTitle}
 *     onStart={() => onCreateMeeting(hostName, meetingTitle || `${hostName}'s Meeting`)}
 *     onBack={() => setActivePage("create")}
 *   />
 * )}
 */

import { useState, useEffect, useRef } from "react";
import { Mic2, Users, ArrowRight, Copy, CheckCheck, Sparkles, Radio, Clock, CheckCircle2 } from "lucide-react";

interface MeetingCodeDisplayProps {
  code: string;
  hostName: string;
  meetingTitle?: string;
  onStart: () => void;
  onBack: () => void;
}

export function MeetingCodeDisplay({ code, hostName, meetingTitle, onStart, onBack }: MeetingCodeDisplayProps) {
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(code); } catch {
      const el = document.createElement("textarea");
      el.value = code; document.body.appendChild(el); el.select();
      document.execCommand("copy"); document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleStart = () => { setStarting(true); timerRef.current = setTimeout(() => onStart(), 500); };
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const title = meetingTitle?.trim() || `${hostName}'s Meeting`;
  const group1 = code.slice(0, 3).split("");
  const group2 = code.slice(3, 6).split("");

  return (
    <>
      <style>{`
        @keyframes _mcd_fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes _mcd_cardUp {
          from { opacity:0; transform:translateY(24px) scale(0.97); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
        @keyframes _mcd_digitPop {
          0%  { opacity:0; transform:translateY(12px) scale(0.72); }
          70% { transform:translateY(-2px) scale(1.06); }
          100%{ opacity:1; transform:translateY(0) scale(1); }
        }
        @keyframes _mcd_blink { 0%,100%{opacity:1} 50%{opacity:0.25} }
        @keyframes _mcd_ping  { 0%{transform:scale(1);opacity:.7} 100%{transform:scale(2.4);opacity:0} }
        @keyframes _mcd_stripe {
          0%  {background-position:0% 0%}
          100%{background-position:200% 0%}
        }
        @keyframes _mcd_shine {
          0%  {transform:translateX(-120%) skewX(-12deg)}
          100%{transform:translateX(280%)  skewX(-12deg)}
        }
        @keyframes _mcd_successPop {
          0%{transform:scale(0.87)} 60%{transform:scale(1.07)} 100%{transform:scale(1)}
        }
        @keyframes _mcd_pulseBlue {
          0%  { box-shadow:0 0 0 0   rgba(37,99,235,.45); }
          70% { box-shadow:0 0 0 10px rgba(37,99,235,0);  }
          100%{ box-shadow:0 0 0 0   rgba(37,99,235,0);   }
        }

        /* Full viewport overlay — no scroll */
        ._mcd_overlay {
          position:fixed; inset:0; z-index:200;
          background:linear-gradient(150deg,#f0f7ff 0%,#e8f0fe 50%,#eef2ff 100%);
          display:flex; flex-direction:column;
          animation:_mcd_fadeIn .2s ease both;
          overflow:hidden; /* prevent any scroll */
        }

        /* Compact topbar */
        ._mcd_topbar {
          display:flex; align-items:center; justify-content:space-between;
          padding:12px 28px;
          background:rgba(255,255,255,.75);
          backdrop-filter:blur(14px);
          border-bottom:1px solid rgba(37,99,235,.10);
          flex-shrink:0;
        }
        ._mcd_backBtn {
          display:inline-flex; align-items:center; gap:7px;
          background:white; border:1.5px solid #e2e8f0;
          border-radius:9px; padding:7px 14px;
          font-size:.83rem; font-weight:600; color:#475569;
          cursor:pointer;
          box-shadow:0 1px 4px rgba(0,0,0,.06);
          transition:all .2s ease;
        }
        ._mcd_backBtn:hover {
          background:#f8fafc; border-color:#bfdbfe; color:#1e40af;
          transform:translateX(-2px);
        }
        ._mcd_crumb {
          display:flex; align-items:center; gap:6px;
          font-size:.78rem; color:#94a3b8; font-weight:500;
        }

        /* Body — flex center, no overflow */
        ._mcd_body {
          flex:1; display:flex; align-items:center; justify-content:center;
          padding:20px 24px;
          min-height:0; /* critical: allows flex child to shrink */
        }

        /* Card */
        ._mcd_card {
          width:100%; max-width:420px;
          background:white;
          border-radius:22px;
          border:1.5px solid #dbeafe;
          box-shadow:
            0 4px 6px rgba(37,99,235,.06),
            0 20px 56px rgba(37,99,235,.11);
          overflow:hidden;
          animation:_mcd_cardUp .48s cubic-bezier(.34,1.4,.64,1) .06s both;
        }
        ._mcd_stripe {
          height:4px;
          background:linear-gradient(90deg,#2563eb,#3b82f6,#60a5fa,#2563eb);
          background-size:200% 100%;
          animation:_mcd_stripe 2.8s linear infinite;
        }

        /* Inner padding — tightened */
        ._mcd_inner { padding:18px 24px 22px; }

        ._mcd_headerRow {
          display:flex; justify-content:space-between; align-items:flex-start;
          margin-bottom:16px;
        }
        ._mcd_iconWrap {
          width:40px; height:40px; border-radius:11px;
          background:linear-gradient(135deg,#2563eb,#3b82f6);
          display:flex; align-items:center; justify-content:center;
          animation:_mcd_pulseBlue 2.4s ease-out infinite;
        }
        ._mcd_readyBadge {
          display:flex; align-items:center; gap:6px;
          background:#f0fdf4; border:1.5px solid #bbf7d0;
          border-radius:999px; padding:5px 12px;
        }
        ._mcd_readyDot {
          width:7px; height:7px; border-radius:50%; background:#22c55e;
          position:relative; animation:_mcd_blink 1.6s ease-in-out infinite;
        }
        ._mcd_readyDot::after {
          content:''; position:absolute; inset:0; border-radius:50%;
          background:#22c55e; animation:_mcd_ping 2s ease-out infinite;
        }

        ._mcd_sublabel {
          font-size:.62rem; font-weight:700; letter-spacing:.09em;
          color:#93c5fd; text-transform:uppercase; margin-bottom:3px;
        }
        ._mcd_title {
          font-size:1rem; font-weight:700; color:#0f172a;
          line-height:1.2; margin:0 0 3px;
        }
        ._mcd_host {
          font-size:.75rem; color:#64748b; margin:0 0 18px;
        }

        /* Code block — tighter padding */
        ._mcd_codeBlock {
          background:linear-gradient(135deg,#eff6ff,#dbeafe);
          border:1.5px solid #bfdbfe; border-radius:16px;
          padding:18px 18px 16px;
          position:relative; overflow:hidden; margin-bottom:14px;
        }
        ._mcd_codeBlock::before {
          content:''; position:absolute; inset:0;
          background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);
          animation:_mcd_shine 3s ease-in-out infinite;
          pointer-events:none;
        }
        ._mcd_codeLabel {
          text-align:center; font-size:.68rem; font-weight:700;
          letter-spacing:.10em; color:#3b82f6; text-transform:uppercase;
          margin-bottom:12px;
        }
        ._mcd_digitsRow {
          display:flex; justify-content:center; align-items:center;
          gap:6px; margin-bottom:14px;
        }
        /* Slightly smaller digits */
        ._mcd_digit {
          width:40px; height:50px; background:white;
          border:1.5px solid #bfdbfe; border-radius:11px;
          display:flex; align-items:center; justify-content:center;
          font-size:1.5rem; font-weight:800; color:#1d4ed8;
          font-variant-numeric:tabular-nums;
          font-family:'SF Mono','Fira Code','Courier New',monospace;
          box-shadow:0 2px 8px rgba(37,99,235,.09);
          animation:_mcd_digitPop .42s cubic-bezier(.34,1.56,.64,1) both;
        }
        ._mcd_sep {
          font-size:1.5rem; color:#93c5fd; font-weight:700;
          line-height:1; user-select:none; padding-bottom:3px; margin:0 1px;
        }

        /* Copy btn — slightly smaller */
        ._mcd_copyBtn {
          width:100%; display:flex; align-items:center; justify-content:center; gap:7px;
          padding:10px 0; border-radius:11px; border:1.5px solid;
          font-size:.78rem; font-weight:600; cursor:pointer;
          transition:all .2s ease; position:relative; z-index:1;
        }
        ._mcd_idle  { background:rgba(255,255,255,.85); border-color:#bfdbfe; color:#2563eb; }
        ._mcd_idle:hover { background:white; border-color:#93c5fd; box-shadow:0 2px 12px rgba(37,99,235,.14); }
        ._mcd_done  {
          background:rgba(240,253,244,.9); border-color:#86efac; color:#16a34a;
          animation:_mcd_successPop .28s ease;
        }

        /* Pills — compact */
        ._mcd_pills { display:flex; gap:8px; margin-bottom:16px; flex-wrap:wrap; }
        ._mcd_pill {
          display:flex; align-items:center; gap:6px;
          padding:7px 12px; border-radius:9px;
          font-size:.72rem; font-weight:500; flex:1; min-width:120px;
        }
        ._mcd_green  { background:#f0fdf4; border:1px solid #bbf7d0; color:#15803d; }
        ._mcd_purple { background:#faf5ff; border:1px solid #e9d5ff; color:#6d28d9; }

        ._mcd_divider { height:1px; background:#f1f5f9; margin:0 0 16px; }

        /* Start button */
        ._mcd_startBtn {
          width:100%; display:flex; align-items:center; justify-content:center; gap:9px;
          padding:14px 0; border-radius:13px; border:none; cursor:pointer;
          background:linear-gradient(135deg,#2563eb,#1d4ed8);
          color:white; font-size:.85rem; font-weight:700;
          box-shadow:0 5px 20px rgba(37,99,235,.33);
          transition:transform .28s cubic-bezier(.34,1.56,.64,1), box-shadow .25s ease, opacity .2s;
        }
        ._mcd_startBtn:hover:not(:disabled) {
          transform:translateY(-3px) scale(1.015);
          box-shadow:0 14px 36px rgba(37,99,235,.40);
        }
        ._mcd_startBtn:active:not(:disabled) { transform:scale(0.98); }
        ._mcd_startBtn:disabled { opacity:.72; cursor:not-allowed; }

        ._mcd_hint {
          display:flex; align-items:center; justify-content:center; gap:5px;
          margin-top:11px; font-size:.68rem; color:#94a3b8;
        }
      `}</style>

      <div className="_mcd_overlay">

        {/* Centered card */}
        <div className="_mcd_body">
          <div className="_mcd_card">
            <div className="_mcd_stripe" />
            <div className="_mcd_inner">

              {/* Icon + READY */}
              <div className="_mcd_headerRow">
                <div className="_mcd_iconWrap">
                  <Mic2 style={{ width: 18, height: 18, color: "white" }} />
                </div>
                <div className="_mcd_readyBadge">
                  <span className="_mcd_readyDot" />
                  <span style={{ fontSize: ".7rem", fontWeight: 700, letterSpacing: ".08em", color: "#16a34a" }}>READY</span>
                </div>
              </div>

              {/* Title */}
              <p className="_mcd_sublabel">Meeting Created</p>
              <h2 className="_mcd_title">{title}</h2>
              <p className="_mcd_host">
                Hosted by <strong style={{ color: "#1e40af" }}>{hostName}</strong>
              </p>

              {/* Code block */}
              <div className="_mcd_codeBlock">
                <p className="_mcd_codeLabel">Share This Code</p>
                <div className="_mcd_digitsRow">
                  {group1.map((d, i) => (
                    <div key={`a${i}`} className="_mcd_digit" style={{ animationDelay: `${.12 + i * .06}s` }}>{d}</div>
                  ))}
                  <span className="_mcd_sep">·</span>
                  {group2.map((d, i) => (
                    <div key={`b${i}`} className="_mcd_digit" style={{ animationDelay: `${.30 + i * .06}s` }}>{d}</div>
                  ))}
                </div>
                <button className={`_mcd_copyBtn ${copied ? "_mcd_done" : "_mcd_idle"}`} onClick={handleCopy}>
                  {copied
                    ? <><CheckCheck style={{ width: 15, height: 15 }} /> Copied!</>
                    : <><Copy style={{ width: 15, height: 15 }} /> Copy code</>}
                </button>
              </div>

              {/* Pills */}
              <div className="_mcd_pills">
                <div className="_mcd_pill _mcd_green">
                  <Radio style={{ width: 13, height: 13, flexShrink: 0 }} />
                  Live transcription on
                </div>
                <div className="_mcd_pill _mcd_purple">
                  <Sparkles style={{ width: 13, height: 13, flexShrink: 0 }} />
                  AI summary ready
                </div>
              </div>

              <div className="_mcd_divider" />

              {/* Start */}
              <button className="_mcd_startBtn" onClick={handleStart} disabled={starting}>
                {starting
                  ? <><CheckCircle2 style={{ width: 17, height: 17 }} /> Starting…</>
                  : <><Users style={{ width: 17, height: 17 }} /> Start Meeting Now <ArrowRight style={{ width: 15, height: 15 }} /></>}
              </button>

              <p className="_mcd_hint">
                <Clock style={{ width: 11, height: 11 }} />
                Share the code with participants before starting
              </p>

            </div>
          </div>
        </div>
      </div>
    </>
  );
}