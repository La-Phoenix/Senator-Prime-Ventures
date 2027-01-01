"use client";
import { useActionState, useState } from "react";
import { track, type Tracked } from "@/app/(store)/actions";
import { Timeline } from "./Timeline";

export function TrackForm({ initial }: { initial: string }) {
  const [state, action, busy] = useActionState<Tracked, FormData>(track, {});
  const [no, setNo] = useState(initial), [phone, setPhone] = useState("");
  return (
    <form className="box" action={action}>
      <h1>Track your order</h1>
      <p className="muted">Follow an order or booking, and get your receipt again.</p>
      <label className="field">Order number<input name="no" value={no} onChange={(e) => setNo(e.target.value)} placeholder="SPV-1001" required /></label>
      <label className="field">Phone number used for the order<input name="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
      <button className="btn" disabled={busy}>{busy ? "Looking..." : "Track order"}</button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.status && <div role="status" className="stack"><h2>{state.no}</h2><Timeline status={state.status} paid={!!state.paid} pickup={!!state.pickup} stay={state.stay} request={state.request} />{state.receipt && <a className="btn gold" href={state.receipt}>View receipt</a>}</div>}
    </form>
  );
}
