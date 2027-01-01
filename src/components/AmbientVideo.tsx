"use client";
import { useEffect, useRef, useState } from "react";

/** A silent background film. It only loads and plays while on screen, and stays still if the visitor prefers that. */
export function AmbientVideo({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const wanted = useRef(true);
  const [playing, setPlaying] = useState(false), [muted, setMuted] = useState(true);
  useEffect(() => {
    const video = ref.current!;
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) wanted.current = false;
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting && wanted.current) video.play().catch(() => {}); else video.pause(); }, { threshold: 0.25 });
    seen.observe(video);
    return () => seen.disconnect();
  }, []);
  const toggle = () => { const v = ref.current!; wanted.current = v.paused; if (v.paused) v.play().catch(() => {}); else v.pause(); };
  return (
    <>
      <video ref={ref} src={src} poster={poster} muted={muted} loop playsInline preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <div className="film-keys">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause video" : "Play video"}>{playing ? "❚❚ Pause" : "▶ Play"}</button>
        <button type="button" onClick={() => setMuted(!muted)} aria-pressed={!muted}>{muted ? "Sound on" : "Sound off"}</button>
      </div>
    </>
  );
}
