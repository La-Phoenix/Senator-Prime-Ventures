import { confirmPayment, isMock, validSignature } from "@/lib/paystack";

export async function POST(req: Request) {
  if (isMock()) return new Response("Not found", { status: 404 });
  const raw = await req.text(); // signatures are computed over the exact bytes
  if (!validSignature(raw, req.headers.get("x-paystack-signature"), req.headers.get("paystack-signature"))) return new Response("Invalid signature", { status: 401 });
  let event: { event?: string; data?: { reference?: string } };
  try { event = JSON.parse(raw); } catch { return new Response("Bad request", { status: 400 }); }
  try {
    if (event.event === "charge.success" && event.data?.reference) await confirmPayment(event.data.reference);
    return Response.json({ received: true });
  } catch (e) {
    console.error("[webhook]", (e as Error).message);
    return new Response("Try again", { status: 500 }); // a 5xx makes Paystack retry
  }
}
