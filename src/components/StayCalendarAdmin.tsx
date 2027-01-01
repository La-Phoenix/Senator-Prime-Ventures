import { addStayBlock, removeStayBlock, syncStayCalendar } from "@/app/admin/actions";
import { niceDay } from "@/lib/stayDates";
import { calendarKey, listBlocks, takenRanges } from "@/lib/stays";
import { siteUrl } from "@/lib/whatsapp";

export async function StayCalendarAdmin({ id, linked, syncedAt }: { id: number; linked: boolean; syncedAt: Date | null }) {
  const [blocks, taken] = await Promise.all([listBlocks(id), takenRanges(id)]);
  const booked = taken.length - blocks.length;
  return (
    <section className="box" aria-label="Calendar">
      <h2>Calendar</h2>
      <p className="muted">{booked} upcoming booking{booked === 1 ? "" : "s"} from this site (see Orders). Close nights you have given out on WhatsApp or elsewhere, so nobody books them here.</p>
      {blocks.map((b) => (
        <div className="line" key={b.id}>
          <span className="grow">{niceDay(b.fromDay)} to {niceDay(b.toDay)}{b.note ? ` · ${b.note}` : ""}</span>
          {b.source === "manual" && <form action={removeStayBlock}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="product" value={id} /><button className="ghost">Open again</button></form>}
        </div>
      ))}
      <form action={addStayBlock} className="row">
        <input type="hidden" name="product" value={id} />
        <label className="field">Closed from<input type="date" name="from" required /></label>
        <label className="field">Open again on<input type="date" name="to" required /></label>
        <label className="field grow">Note<input name="note" maxLength={80} /></label>
        <button className="btn">Close these nights</button>
      </form>
      <h2>Airbnb sync</h2>
      {linked
        ? <form action={syncStayCalendar} className="row"><input type="hidden" name="product" value={id} /><button className="ghost">Sync now</button><span className="muted">{syncedAt ? `Last synced ${syncedAt.toLocaleString("en-GB", { timeZone: "Africa/Lagos" })}` : "Not synced yet"}</span></form>
        : <p className="muted">To bring in Airbnb bookings, paste the listing&apos;s calendar export link in the details above and save.</p>}
      <label className="field">Paste this link into Airbnb (import calendar) so bookings made here close those nights there<input readOnly value={`${siteUrl()}/stays/${id}/calendar?k=${calendarKey(id)}`} /></label>
      <p className="muted">Airbnb refreshes linked calendars on its own timetable, sometimes hours apart, so check before confirming last-minute requests. This link works once the site is online.</p>
    </section>
  );
}
