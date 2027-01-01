import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToBag } from "@/components/Bag";
import { Gallery } from "@/components/Gallery";
import { ProductCard } from "@/components/ProductCard";
import { sized } from "@/lib/media";
import { StayView } from "@/components/StayView";
import { priceLabel } from "@/lib/money";
import { publicProduct, publicProducts } from "@/lib/store";
import { siteUrl, whatsappLink } from "@/lib/whatsapp";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await publicProduct((await params).slug);
  return p ? { title: p.name, description: p.description.slice(0, 160) || undefined } : {};
}

export default async function Product({ params }: Props) {
  const p = await publicProduct((await params).slug);
  if (!p) notFound();
  if (p.category.sellingMode === "stay") return <StayView p={p} />;
  const related = (await publicProducts({ categoryId: p.categoryId, limit: 5 })).filter((r) => r.id !== p.id).slice(0, 4);
  const wa = whatsappLink(`Hello Senator Prime Ventures, I am asking about: ${p.name} (${priceLabel(p.priceKobo)}). ${siteUrl()}/p/${p.slug}`);
  const line = p.category.sellingMode === "buy" && p.quantity > 0 && p.priceKobo > 0 ? { id: p.id, name: p.name, priceKobo: p.priceKobo, image: sized(p.images[0], 200), max: p.quantity } : null;
  const details = p.category.fields.filter((f) => p.attributes[f.key]);
  return (
    <main className="wrap sec enter">
      <Link href={`/c/${p.category.slug}`}>← {p.category.name}</Link>
      <div className="two">
        <Gallery name={p.name} images={p.images} video={p.video} />
        <div className="stack">
          <h1>{p.name}</h1>
          <p className="price big">{priceLabel(p.priceKobo)}</p>
          <p className="muted">{p.condition === "new" ? "New" : "Used"} · {p.quantity ? "Available" : "Sold out"}</p>
          {p.description && <p style={{ whiteSpace: "pre-line" }}>{p.description}</p>}
          {line && <AddToBag line={line} />}
          <a className={line ? "ghost" : "btn"} href={wa} target="_blank" rel="noreferrer">Chat on WhatsApp about this</a>
          {details.length > 0 && <dl className="specs">{details.map((f) => <div key={f.key}><dt>{f.label}</dt><dd>{p.attributes[f.key]}</dd></div>)}</dl>}
        </div>
      </div>
      {related.length > 0 && <section className="sec"><div className="head"><h2>You may also like</h2></div><div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
      <div className="buybar"><strong>{priceLabel(p.priceKobo)}</strong>{line ? <AddToBag line={line} /> : <a className="btn" href={wa} target="_blank" rel="noreferrer">Chat about this</a>}</div>
    </main>
  );
}
