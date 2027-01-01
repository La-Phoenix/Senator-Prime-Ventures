"use client";
import { useState, useTransition } from "react";
import { bookStay, requestStay } from "@/app/(store)/actions";
import { formatNaira } from "@/lib/money";
import { addDays, MAX_DAYS_AHEAD, MAX_NIGHTS, niceDay, nightsBetween, type Range } from "@/lib/stayDates";
import { whatsappLink } from "@/lib/whatsapp";

type Stay = { id: number; name: string; url: string; priceKobo: number; cautionKobo: number; guests: number };
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const shiftMonth = (month: string, n: number) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };

export function BookingPanel({ stay, taken, today }: { stay: Stay; taken: Range[]; today: string }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [from, setFrom] = useState(""), [to, setTo] = useState("");
  const [guests, setGuests] = useState(Math.min(2, stay.guests));
  const [details, setDetails] = useState(false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const booked = (day: string) => taken.some((r) => r.from <= day && day < r.to);
  const last = addDays(today, MAX_DAYS_AHEAD);
  // Choosing a check-out: every night in between must be free (leaving on someone's arrival day is fine).
  const canEnd = (day: string) => !!from && !to && day > from && nightsBetween(from, day) <= MAX_NIGHTS && !taken.some((r) => r.from < day && r.to > from);
  const canStart = (day: string) => day >= today && day < last && !booked(day);
  function pick(day: string) {
    setError("");
    if (canEnd(day)) setTo(day);
    else if (canStart(day)) { setFrom(day); setTo(""); setDetails(false); }
  }

  const nights = from && to ? nightsBetween(from, to) : 0;
  const first = new Date(`${month}-01T00:00:00Z`);
  const blanks = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const wa = whatsappLink(`Hello Senator Prime Ventures, I would like to stay at ${stay.name}.${nights ? `\nCheck-in: ${niceDay(from)}\nCheck-out: ${niceDay(to)} (${nights} night${nights > 1 ? "s" : ""})` : ""}\nGuests: ${guests}\n${stay.url}`);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const details = { productId: stay.id, from, to, guests, name: f.get("name"), phone: f.get("phone"), note: f.get("note") };
    start(async () => {
      const result = stay.priceKobo ? await bookStay({ ...details, email: f.get("email") }) : await requestStay(details);
      if ("error" in result) setError(result.error);
      else location.assign(result.url);
    });
  }

  return (
    <div className="book box" id="book">
      <p className="price big">{stay.priceKobo ? <>{formatNaira(stay.priceKobo)}<small> / night</small></> : "Price on request"}</p>
      <div className="dates" aria-live="polite">
        <span className={!from || to ? "" : "done"}><small>Check-in</small>{from ? niceDay(from) : "Choose a day"}</span>
        <span className={from && !to ? "now" : ""}><small>Check-out</small>{to ? niceDay(to) : "Choose a day"}</span>
      </div>
      <div className="cal">
        <div className="cal-head">
          <button type="button" aria-label="Previous month" disabled={month <= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
          <strong>{monthName.format(first)}</strong>
          <button type="button" aria-label="Next month" disabled={month >= last.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
        </div>
        <div className="cal-grid">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <i key={d} aria-hidden>{d}</i>)}
          {Array.from({ length: blanks }, (_, i) => <i key={`b${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const day = `${month}-${String(i + 1).padStart(2, "0")}`;
            const edge = day === from || day === to, inside = !!to && day > from && day < to;
            const open = canEnd(day) || canStart(day);
            return <button key={day} type="button" data-day={day} className={[edge && "edge", inside && "in", booked(day) && "gone"].filter(Boolean).join(" ")} disabled={!open} aria-pressed={edge} aria-label={`${niceDay(day)}${booked(day) ? ", booked" : ""}`} onClick={() => pick(day)}>{i + 1}</button>;
          })}
        </div>
      </div>
      <div className="row between">
        <span><strong>Guests</strong> <small className="muted">up to {stay.guests}</small></span>
        <span className="row" style={{ gap: 10 }}>
          <button type="button" className="step" aria-label="Fewer guests" disabled={guests <= 1} onClick={() => setGuests(guests - 1)}>−</button>
          <strong aria-live="polite">{guests}</strong>
          <button type="button" className="step" aria-label="More guests" disabled={guests >= stay.guests} onClick={() => setGuests(guests + 1)}>+</button>
        </span>
      </div>
      {nights > 0 && stay.priceKobo > 0 && (
        <dl className="specs">
          <div><dt>{formatNaira(stay.priceKobo)} × {nights} night{nights > 1 ? "s" : ""}</dt><dd>{formatNaira(stay.priceKobo * nights)}</dd></div>
          {stay.cautionKobo > 0 && <div><dt>Caution deposit</dt><dd>{formatNaira(stay.cautionKobo)}</dd></div>}
          <div><dt><strong>Total</strong></dt><dd><strong>{formatNaira(stay.priceKobo * nights + stay.cautionKobo)}</strong></dd></div>
        </dl>
      )}
      {!nights && <button type="button" className="btn gold" disabled>{from ? "Now choose your check-out day" : "Choose your dates"}</button>}
      {nights > 0 && stay.priceKobo > 0 && !details && <button type="button" className="btn gold" onClick={() => setDetails(true)}>Book these nights</button>}
      {nights > 0 && (details || !stay.priceKobo) && (
        <form className="stack enter" onSubmit={submit}>
          {!stay.priceKobo && <p><strong>{nights} night{nights > 1 ? "s" : ""}, {guests} guest{guests > 1 ? "s" : ""}.</strong> Send us your request and we will reply on WhatsApp with the price and confirm your dates. Nothing to pay now.</p>}
          <label className="field">Full name<input name="name" autoComplete="name" required /></label>
          <label className="field">Phone number<input name="phone" type="tel" autoComplete="tel" required /></label>
          {stay.priceKobo > 0 && <label className="field">Email for your receipt<input name="email" type="email" autoComplete="email" required /></label>}
          <label className="field">Anything we should know? (optional)<input name="note" maxLength={300} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn gold" disabled={busy}>{busy ? "Sending..." : stay.priceKobo ? "Pay with Paystack" : "Send booking request"}</button>
        </form>
      )}
      <a className="ghost" href={wa} target="_blank" rel="noreferrer">Ask a question on WhatsApp</a>
    </div>
  );
}
