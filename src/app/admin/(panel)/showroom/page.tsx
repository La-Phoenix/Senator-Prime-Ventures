/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { deleteScene, toggleScene } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { NewScene } from "@/components/NewScene";
import { Notice } from "@/components/Notice";
import { requireAdmin } from "@/lib/adminAuth";
import { listScenes } from "@/lib/showroom";

export default async function ShowroomAdmin({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await requireAdmin();
  const [{ notice }, scenes] = await Promise.all([searchParams, listScenes(false)]);
  return (
    <>
      <h1>Showroom</h1>
      <p className="muted">Add photos of your spaces, then mark the products in them. Only published products show in the store.</p>
      <Notice text={notice} />
      <section className="box" aria-label="Your scenes">
        {!scenes.length && <p className="muted">No scenes yet. Add your first one below.</p>}
        {scenes.map((s) => (
          <div className="line open" key={s.id}>
            <img className="thumb" src={s.image} alt="" />
            <div className="grow"><Link className="cover" href={`/admin/showroom/${s.id}`}><strong>{s.name}</strong></Link> {!s.visible && <span className="pill">Hidden</span>}<div className="muted">{s.tags.length} {s.tags.length === 1 ? "product" : "products"} marked</div></div>
            <Link className="ghost" href={`/admin/showroom/${s.id}`}>Mark products</Link>
            <form action={toggleScene}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="visible" value={String(!s.visible)} /><button className="ghost">{s.visible ? "Hide" : "Show"}</button></form>
            <form action={deleteScene}><input type="hidden" name="id" value={s.id} /><ConfirmButton question={`Delete the scene ${s.name}?`}>Delete</ConfirmButton></form>
          </div>
        ))}
      </section>
      <section className="box"><h2>Add a scene</h2><NewScene key={scenes.length} /></section>
    </>
  );
}
