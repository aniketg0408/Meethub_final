import { useEffect, useRef, useState } from "react";
import { useMicLevel } from "./useMicLevel";

export function MicLevelIndicator({ active }: { active: boolean }) {
  const db = useMicLevel(active);

  // 🎯 WHISPER-OPTIMIZED THRESHOLDS (16kHz)
  // Based on real-world Whisper recognition requirements
  const MIN_SPEECH_DB = -40; // Below = too quiet for Whisper
  const OPTIMAL_MIN_DB = -32; // Start of reliable range
  const OPTIMAL_MAX_DB = -12; // End of optimal range
  const MAX_LOUD_DB = -6; // Above = too loud/clipping risk

  // Normalize for display (0 to 1)
  const rawLevel = Math.min(
    Math.max((db - MIN_SPEECH_DB) / (MAX_LOUD_DB - MIN_SPEECH_DB), 0),
    1
  );

  // Smooth animation
  const [level, setLevel] = useState(0);
  const smoothRef = useRef(0);

  useEffect(() => {
    let raf: number;
    const animate = () => {
      smoothRef.current += (rawLevel - smoothRef.current) * 0.25;
      setLevel(smoothRef.current);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [rawLevel]);

  // Status logic for Whisper
  const getStatus = () => {
    if (!active || db < MIN_SPEECH_DB)
      return {
        text: "TOO QUIET",
        color: "text-red-600",
        barColor: "from-red-400 to-red-500",
        glow: "shadow-[0_0_8px_rgba(239,68,68,0.4)]",
      };
    if (db < OPTIMAL_MIN_DB)
      return {
        text: "LOW",
        color: "text-yellow-600",
        barColor: "from-yellow-400 to-yellow-500",
        glow: "shadow-[0_0_10px_rgba(234,179,8,0.5)]",
      };
    if (db <= OPTIMAL_MAX_DB)
      return {
        text: "PERFECT",
        color: "text-green-600",
        barColor: "from-green-400 to-green-500",
        glow: "shadow-[0_0_12px_rgba(34,197,94,0.6)]",
      };
    return {
      text: "TOO LOUD",
      color: "text-orange-600",
      barColor: "from-orange-400 to-red-500",
      glow: "shadow-[0_0_14px_rgba(249,115,22,0.7)]",
    };
  };

  const status = getStatus();

  if (!active) return null;

  return (
    <div className="fixed right-4 z-50 inline-flex items-center gap-3 bg-white/95 backdrop-blur-sm rounded-xl px-4 py-2 shadow-lg border border-gray-200" style={{ top: '0.700rem' }}>
      {/* Label */}
      <div className="flex items-center gap-2">
        <div className="flex flex-col items-start">
          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wide leading-none">
            Mic Level
          </span>
          <span className={`text-[11px] font-bold ${status.color} leading-none mt-0.5`}>
            {status.text}
          </span>
        </div>
      </div>

      {/* Meter Bar - Wide and Thin */}
      <div className="relative w-64 h-3 bg-gray-200 rounded-full overflow-hidden">
        {/* Progress Bar */}
        <div
          className={`h-full origin-left transition-all duration-150 ease-out rounded-full bg-gradient-to-r ${status.barColor} ${status.glow}`}
          style={{
            transform: `scaleX(${level})`,
          }}
        />

        {/* Threshold Markers */}
        <div className="absolute inset-0 flex items-center pointer-events-none">
          {/* Optimal Zone Start Marker */}
          <div
            className="absolute h-full w-0.5 bg-white/60"
            style={{
              left: `${
                ((OPTIMAL_MIN_DB - MIN_SPEECH_DB) /
                  (MAX_LOUD_DB - MIN_SPEECH_DB)) *
                100
              }%`,
            }}
          />
          {/* Optimal Zone End Marker */}
          <div
            className="absolute h-full w-0.5 bg-white/60"
            style={{
              left: `${
                ((OPTIMAL_MAX_DB - MIN_SPEECH_DB) /
                  (MAX_LOUD_DB - MIN_SPEECH_DB)) *
                100
              }%`,
            }}
          />
        </div>
      </div>

      {/* dB Value */}
      <span className="text-xs font-mono text-gray-600 bg-gray-100 px-2 py-1 rounded min-w-[48px] text-center">
        {Math.round(db)} dB
      </span>
    </div>
  );
}