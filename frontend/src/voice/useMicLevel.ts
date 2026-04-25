// 🔊 Mic loudness detector (OBS-style, dB based)
import { useEffect, useRef, useState } from "react";

export function useMicLevel(active: boolean) {
  const [level, setLevel] = useState(-60); // dB
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataRef = useRef<Uint8Array | null>(null);
  const rafRef = useRef<number>();

  useEffect(() => {
    if (!active) return;

    let stream: MediaStream;
    let audioCtx: AudioContext;

    async function init() {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;

      source.connect(analyser);
      dataRef.current = new Uint8Array(analyser.fftSize);

      tick();
    }

    function tick() {
      if (!analyserRef.current || !dataRef.current) return;

      analyserRef.current.getByteTimeDomainData(dataRef.current);

      let sum = 0;
      for (let i = 0; i < dataRef.current.length; i++) {
        const v = (dataRef.current[i] - 128) / 128;
        sum += v * v;
      }

      const rms = Math.sqrt(sum / dataRef.current.length);

      // 🔥 RMS → dB (key change)
      const db = rms > 0 ? 20 * Math.log10(rms) : -100;

      // Clamp to useful range
      setLevel(Math.max(db, -60));

      rafRef.current = requestAnimationFrame(tick);
    }

    init();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stream?.getTracks().forEach((t) => t.stop());
      audioCtx?.close();
    };
  }, [active]);

  return level; // returns dB
}
