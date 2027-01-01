"use client";
import Link from "next/link";
import { useState } from "react";

export type TickerItem = { text: string; href: string };

/** The moving strip at the top of the store. Two identical halves make the loop seamless. */
export function Ticker({ items }: { items: TickerItem[] }) {
  const [paused, setPaused] = useState(false);
  // Repeated so one half is always wider than a large screen.
  const half = [...items, ...items];
  return (
    <div className={paused ? "ticker paused" : "ticker"} role="region" aria-label="Store highlights">
      <div className="ticker-view">
        <div className="ticker-run">
          {[...half, ...half].map((item, i) => {
            // Only the first copy of each message is read out or reached with the keyboard.
            const extra = i >= items.length;
            const props = { "aria-hidden": extra || undefined, tabIndex: extra ? -1 : undefined };
            return item.href.startsWith("/")
              ? <Link key={i} href={item.href} {...props}>{item.text}</Link>
              : <a key={i} href={item.href} target="_blank" rel="noreferrer" {...props}>{item.text}</a>;
          })}
        </div>
      </div>
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play moving banner" : "Pause moving banner"}>{paused ? "▶" : "❚❚"}</button>
    </div>
  );
}
