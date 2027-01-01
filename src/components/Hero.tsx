"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useState } from "react";

export type Slide = { label: string; title: string; text: string; image: string; href: string };

export function Hero({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setAt((n) => (n + 1) % slides.length), 6000);
    return () => clearTimeout(t);
  }, [at, paused, slides.length]);
  const s = slides[at];
  return (
    <section className={paused ? "stage paused" : "stage"} aria-roledescription="carousel">
      {slides.map((x, i) => <img key={x.label} src={x.image} alt="" className={i === at ? "slide on" : "slide"} loading={i ? "lazy" : "eager"} fetchPriority={i ? "auto" : "high"} />)}
      <div className="shade" />
      <div className="hero-text" key={at}><h1><small className="eyebrow">Senator Prime Ventures</small>{s.title}</h1><p>{s.text}</p><div><Link className="btn gold" href={s.href}>Shop {s.label.toLowerCase()}</Link></div></div>
      <div className="progress">
        {slides.map((x, i) => <button key={x.label} type="button" className={i === at ? "on" : ""} aria-current={i === at} onClick={() => setAt(i)}><span>{x.label}</span><i>{i === at && <b />}</i></button>)}
        <button type="button" className="pause" onClick={() => setPaused(!paused)} aria-label={paused ? "Play slideshow" : "Pause slideshow"}>{paused ? "▶" : "❚❚"}</button>
      </div>
    </section>
  );
}
