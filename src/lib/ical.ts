import { addDays, isDay, type Range } from "./stayDates";

const day = (v: string) => { const s = `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`; return isDay(s) ? s : null; };

/** Reads the booked ranges out of an iCalendar file. DTEND is the check-out day, as Airbnb writes it. */
export function parseIcal(text: string): Range[] {
  const out: Range[] = [];
  for (const event of text.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1)) {
    if (/^STATUS:CANCELLED/m.test(event)) continue;
    const from = day(/^DTSTART[^:\r\n]*:(\d{8})/m.exec(event)?.[1] ?? "");
    if (!from) continue;
    const to = day(/^DTEND[^:\r\n]*:(\d{8})/m.exec(event)?.[1] ?? "") ?? addDays(from, 1);
    out.push({ from, to: to > from ? to : addDays(from, 1) });
  }
  return out.slice(0, 1000);
}

export function buildIcal(events: (Range & { uid: string })[]): string {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const compact = (d: string) => d.replaceAll("-", "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Senator Prime Ventures//Stays//EN",
    ...events.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.uid}@senatorprime`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(e.from)}`, `DTEND;VALUE=DATE:${compact(e.to)}`, "SUMMARY:Booked", "END:VEVENT"]),
    "END:VCALENDAR", ""].join("\r\n");
}
