"use client";
/* eslint-disable @next/next/no-img-element */
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isStandalone, promptInstall, useCanPrompt } from "./InstallApp";

const AGAIN_AFTER = 14 * 86_400_000;
// Nothing should sit over someone while they are paying or reading a receipt.
const QUIET = ["/checkout", "/pay", "/order"];

/** A small card offering to install the app. It never covers the page, and stays away once dismissed. */
export function InstallNudge({ app, storageKey }: { app: string; storageKey: string }) {
  const path = usePathname();
  const canPrompt = useCanPrompt();
  const [device, setDevice] = useState<"ios" | "android" | "other" | null>(null);

  useEffect(() => {
    if (isStandalone()) return;
    try { if (Date.now() - Number(localStorage.getItem(storageKey)) < AGAIN_AFTER) return; } catch { return; }
    const ua = navigator.userAgent;
    // An iPad reports itself as a Mac, but has a touch screen.
    const ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const t = setTimeout(() => setDevice(ios ? "ios" : /android/i.test(ua) ? "android" : "other"), 2500);
    return () => clearTimeout(t);
  }, [storageKey]);

  // Computers are only asked when the browser can install with one click.
  if (!device || (device === "other" && !canPrompt) || QUIET.some((q) => path.startsWith(q))) return null;
  const dismiss = () => { try { localStorage.setItem(storageKey, String(Date.now())); } catch { /* private window */ } setDevice(null); };

  return (
    <aside className="nudge" aria-label={`Install ${app}`}>
      <img src="/icons/icon-192.png" alt="" width={44} height={44} />
      <p><strong>Install {app}</strong>
        <span>{canPrompt ? "Opens from your home screen, like any app." : device === "ios" ? "Tap the Share button, then “Add to Home Screen”." : "Open the browser menu, then “Add to Home screen”."}</span></p>
      {canPrompt && <button type="button" className="btn gold" onClick={async () => { await promptInstall(); dismiss(); }}>Install</button>}
      <button type="button" className="x" aria-label="Not now" onClick={dismiss}>✕</button>
    </aside>
  );
}
