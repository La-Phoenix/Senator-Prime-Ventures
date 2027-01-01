"use client";
import { useSyncExternalStore } from "react";

export type Line = { id: number; qty: number; name: string; priceKobo: number; image: string; max: number };
const KEY = "spv-bag", EMPTY: Line[] = [];
const listeners = new Set<() => void>();
let raw: string | null = null, cached: Line[] = EMPTY;

function read(): Line[] {
  const now = localStorage.getItem(KEY);
  if (now !== raw) {
    raw = now;
    try { const parsed = JSON.parse(now ?? "[]"); cached = Array.isArray(parsed) ? parsed : EMPTY; } catch { cached = EMPTY; }
  }
  return cached;
}
export function setBag(lines: Line[]) { localStorage.setItem(KEY, JSON.stringify(lines)); listeners.forEach((l) => l()); }
export function addToBag(line: Omit<Line, "qty">) {
  const lines = read(), hit = lines.find((l) => l.id === line.id);
  setBag(hit ? lines.map((l) => (l.id === line.id ? { ...line, qty: Math.min(l.qty + 1, line.max) } : l)) : [...lines, { ...line, qty: 1 }]);
}
const subscribe = (l: () => void) => { listeners.add(l); addEventListener("storage", l); return () => { listeners.delete(l); removeEventListener("storage", l); }; };
export const useBag = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const bagTotal = (lines: Line[]) => lines.reduce((n, l) => n + l.priceKobo * l.qty, 0);
