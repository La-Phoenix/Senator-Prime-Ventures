"use client";
import { useSyncExternalStore } from "react";

const THEMES = ["light", "dark", "system"] as const;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const current = () => document.documentElement.dataset.theme ?? "light";

export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, current, () => "light");
  const pick = (t: string) => {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("spv-theme", t); } catch { /* private mode */ }
    listeners.forEach((l) => l());
  };
  return (
    <div className="themes" role="group" aria-label="Colour theme">
      {THEMES.map((t) => <button key={t} type="button" aria-pressed={theme === t} onClick={() => pick(t)}>{t}</button>)}
    </div>
  );
}
