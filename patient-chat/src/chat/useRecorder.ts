import { useEffect, useMemo, useRef } from 'react';

/** Real microphone capture. start() is false when the browser or the patient refuses. */
export function useRecorder() {
  const rec = useRef<{ r: MediaRecorder; chunks: Blob[]; at: number } | null>(null);
  const api = useMemo(() => ({
    async start() {
      if (rec.current) return false;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const r = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        r.start();
        rec.current = { r, chunks, at: Date.now() };
        return true;
      } catch {
        return false;
      }
    },
    stop(): Promise<{ blob: Blob; seconds: number } | null> {
      const c = rec.current;
      rec.current = null;
      if (!c) return Promise.resolve(null);
      return new Promise((resolve) => {
        c.r.onstop = () => {
          c.r.stream.getTracks().forEach((t) => t.stop());
          resolve({ blob: new Blob(c.chunks, { type: c.r.mimeType }), seconds: Math.max(1, Math.round((Date.now() - c.at) / 1000)) });
        };
        c.r.stop();
      });
    },
  }), []);
  useEffect(() => () => { void api.stop(); }, [api]);
  return api;
}
