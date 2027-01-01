import { removeZone, saveZone, toggleZone } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Notice } from "@/components/Notice";
import { requireAdmin } from "@/lib/adminAuth";
import { listZones } from "@/lib/orders";

export default async function Delivery({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await requireAdmin();
  const [{ notice }, zones] = await Promise.all([searchParams, listZones()]);
  return (
    <>
      <h1>Delivery areas</h1>
      <p className="muted">Shoppers pick one of these at checkout. With none switched on, checkout offers pickup only.</p>
      <Notice text={notice} />
      <section className="box" aria-label="Your areas">
        {!zones.length && <p className="muted">No areas yet.</p>}
        {zones.map((z) => (
          <div className="line" key={`${z.id}-${z.name}-${z.feeKobo}`}>
            <form action={saveZone} className="row grow"><input type="hidden" name="id" value={z.id} />
              <label className="field grow">Area<input name="name" defaultValue={z.name} required /></label>
              <label className="field">Fee (₦)<input name="fee" defaultValue={z.feeKobo / 100} inputMode="decimal" required /></label>
              <button className="ghost">Save</button>
            </form>
            <form action={toggleZone}><input type="hidden" name="id" value={z.id} /><input type="hidden" name="active" value={String(!z.active)} /><button className="ghost">{z.active ? "Switch off" : "Switch on"}</button></form>
            <form action={removeZone}><input type="hidden" name="id" value={z.id} /><ConfirmButton question={`Delete ${z.name}?`}>Delete</ConfirmButton></form>
          </div>
        ))}
      </section>
      <form action={saveZone} className="box" key={zones.length}><h2>Add an area</h2><div className="row">
        <label className="field grow">New area name<input name="name" placeholder="e.g. Lagos Mainland" required /></label>
        <label className="field">New area fee (₦)<input name="fee" inputMode="decimal" required /></label>
      </div><div><button className="btn">Add area</button></div></form>
    </>
  );
}
