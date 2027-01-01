import { timingSafeEqual } from "node:crypto";
import { calendarKey, exportCalendar } from "@/lib/stays";

/** The link the owner pastes into Airbnb so nights booked here are closed there too. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id) || 0;
  const given = Buffer.from(new URL(req.url).searchParams.get("k") ?? ""), real = Buffer.from(calendarKey(id));
  if (!id || given.length !== real.length || !timingSafeEqual(given, real)) return new Response("Not found", { status: 404 });
  return new Response(await exportCalendar(id), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" } });
}
