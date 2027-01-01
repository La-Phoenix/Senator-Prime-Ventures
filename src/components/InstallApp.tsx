"use client";
import { useEffect, useState, useSyncExternalStore } from "react";

type PromptEvent = Event & { prompt: () => Promise<void> };
let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as PromptEvent; emit(); });
  window.addEventListener("appinstalled", () => { deferred = null; emit(); });
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const isStandalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

export const useCanPrompt = () => useSyncExternalStore(subscribe, () => !!deferred, () => false);
export async function promptInstall() { const event = deferred; if (!event) return; deferred = null; await event.prompt(); emit(); }

/** Always offers a way to install: the browser's own prompt where there is one, plain steps otherwise. */
export function InstallApp({ label, className = "ghost" }: { label: string; className?: string }) {
  const installed = useSyncExternalStore(subscribe, isStandalone, () => false);
  const [help, setHelp] = useState("");
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);
  if (installed) return null;
  async function install() {
    if (deferred) return promptInstall();
    setHelp(help ? "" : /iphone|ipad|ipod/i.test(navigator.userAgent)
      ? "On iPhone or iPad: tap the Share button, then “Add to Home Screen”."
      : "Open your browser menu, then choose “Install app” or “Add to Home screen”.");
  }
  return (
    <span className="install">
      <button type="button" className={className} onClick={install}>{label}</button>
      {help && <span className="install-help" role="status">{help}</span>}
    </span>
  );
}
