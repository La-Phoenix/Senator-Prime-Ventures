import Link from "next/link";
import { removeCategory, reorderCategory, toggleCategory } from "@/app/admin/actions";
import { CategoryForm } from "@/components/CategoryForm";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Notice } from "@/components/Notice";
import { requireAdmin } from "@/lib/adminAuth";
import { listCategories } from "@/lib/catalog";
import { SELLING_MODES } from "@/lib/constants";

export default async function Categories({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await requireAdmin();
  const [{ notice }, categories] = await Promise.all([searchParams, listCategories()]);
  return (
    <>
      <h1>Categories</h1>
      <Notice text={notice} />
      <section className="box" aria-label="Your categories">
        {!categories.length && <p className="muted">No categories yet. Add your first one below.</p>}
        {categories.map((c, i) => (
          <div className="line open" key={c.id}>
            <div className="grow">
              <Link className="cover" href={`/admin/categories/${c.id}`}><strong>{c.name}</strong></Link> <span className="pill">{SELLING_MODES[c.sellingMode]}</span> {!c.visible && <span className="pill">Hidden</span>}
              <div className="muted">{c.fields.map((f) => f.label).join(", ") || "No extra fields"}</div>
            </div>
            <form action={reorderCategory} className="row"><input type="hidden" name="id" value={c.id} />
              <button className="ghost" name="direction" value="up" disabled={i === 0} aria-label={`Move ${c.name} up`}>↑</button>
              <button className="ghost" name="direction" value="down" disabled={i === categories.length - 1} aria-label={`Move ${c.name} down`}>↓</button>
            </form>
            <form action={toggleCategory}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="visible" value={String(!c.visible)} /><button className="ghost">{c.visible ? "Hide" : "Show"}</button></form>
            <Link className="ghost" href={`/admin/categories/${c.id}`}>Edit</Link>
            <form action={removeCategory}><input type="hidden" name="id" value={c.id} /><ConfirmButton question={`Delete the category ${c.name}?`}>Delete</ConfirmButton></form>
          </div>
        ))}
      </section>
      <section className="box"><h2>Add a category</h2><CategoryForm key={categories.length} /></section>
    </>
  );
}
