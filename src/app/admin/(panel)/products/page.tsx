/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { removeProduct, toggleProduct } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Notice } from "@/components/Notice";
import { requireAdmin } from "@/lib/adminAuth";
import { listProducts } from "@/lib/catalog";
import { priceLabel } from "@/lib/money";

export default async function Products({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await requireAdmin();
  const [{ notice }, products] = await Promise.all([searchParams, listProducts()]);
  return (
    <>
      <div className="row between"><h1>Products</h1><Link className="btn" href="/admin/products/new">Add product</Link></div>
      <Notice text={notice} />
      <section className="box" aria-label="Your products">
        {!products.length && <p className="muted">No products yet. Add your first one with a photo.</p>}
        {products.map((p) => (
          <div className="line open" key={p.id}>
            {p.cover ? <img className="thumb" src={p.cover} alt="" /> : <span className="thumb" />}
            <div className="grow">
              <Link className="cover" href={`/admin/products/${p.id}`}><strong>{p.name}</strong> ›</Link> <span className="pill">{p.status === "published" ? "Published" : "Draft"}</span> {p.hasVideo && <span className="pill">Video</span>}
              <div className="muted">{p.category} · {priceLabel(p.priceKobo)} · {p.quantity} in stock</div>
            </div>
            <form action={toggleProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="publish" value={String(p.status !== "published")} /><button className="ghost">{p.status === "published" ? "Unpublish" : "Publish"}</button></form>
            <Link className="ghost" href={`/admin/products/${p.id}`}>Edit</Link>
            <form action={removeProduct}><input type="hidden" name="id" value={p.id} /><ConfirmButton question={`Delete ${p.name}?`}>Delete</ConfirmButton></form>
          </div>
        ))}
      </section>
    </>
  );
}
