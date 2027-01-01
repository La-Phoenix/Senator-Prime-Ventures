/** Calendar days as "YYYY-MM-DD". A range runs from check-in up to, not including, check-out. */
export type Range = { from: string; to: string };
export const MAX_NIGHTS = 60;
export const MAX_DAYS_AHEAD = 365;

export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
export const nightsBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
export const todayInLagos = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(now);
export const overlaps = (a: Range, b: Range) => a.from < b.to && a.to > b.from;
export const niceDay = (day: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(day));
