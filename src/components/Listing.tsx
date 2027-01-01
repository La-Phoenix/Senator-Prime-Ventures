import Link from "next/link";
import { ProductCard } from "./ProductCard";
import type { PublicProduct, Sort } from "@/lib/store";

const SORTS: [Sort, string][] = [["new", "Newest"], ["low", "Price: low to high"], ["high", "Price: high to low"]];
export const toSort = (v: unknown): Sort => (v === "low" || v === "high" ? v : "new");

export function Listing({ title, products, base, sort, pick }: { title: string; products: PublicProduct[]; base: string; sort: Sort; pick?: string }) {
  // The piece tapped in the showroom goes first.
  const ordered = [...products].sort((a, b) => Number(b.slug === pick) - Number(a.slug === pick));
  const href = (s: Sort) => `${base}${base.includes("?") ? "&" : "?"}sort=${s}${pick ? `&pick=${pick}` : ""}`;
  return (
    <main className="wrap sec enter">
      <div className="head"><div><h1>{title}</h1><p className="muted">{products.length} {products.length === 1 ? "item" : "items"}</p></div>
        <nav className="sorts" aria-label="Sort by">{SORTS.map(([s, label]) => <Link key={s} href={href(s)} aria-current={s === sort || undefined} scroll={false}>{label}</Link>)}</nav></div>
      {ordered.length ? <div className="grid">{ordered.map((p) => <ProductCard key={p.id} p={p} picked={p.slug === pick} />)}</div>
        : <div className="box"><p className="muted">Nothing here yet. Ask us on WhatsApp, or browse something else.</p><div><Link className="btn" href="/shop">Browse everything</Link></div></div>}
    </main>
  );
}
