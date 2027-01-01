import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { AddToBag } from "@/components/Bag";
import { Gallery } from "@/components/Gallery";
import { ProductCard } from "@/components/ProductCard";
import { sized } from "@/lib/media";
import { StayView } from "@/components/StayView";
import { priceLabel } from "@/lib/money";
import { absolute, clip, pageMeta, SITE_NAME } from "@/lib/seo";
import { publicProduct, publicProducts } from "@/lib/store";
import { siteUrl, whatsappLink } from "@/lib/whatsapp";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await publicProduct((await params).slug);
  if (!p) return {};
  return pageMeta({ title: p.name, path: `/p/${p.slug}`, image: p.images[0], description: clip(p.description || `${p.name}, ${p.category.name.toLowerCase()} from Senator Prime Ventures in Nigeria.`) });
}

export default async function Product({ params }: Props) {
  const p = await publicProduct((await params).slug);
  if (!p) notFound();
  const url = absolute(`/p/${p.slug}`), stay = p.category.sellingMode === "stay";
  const about = { name: p.name, url, image: p.images.map((i) => absolute(sized(i, 1200))), description: p.description || undefined };
  const data = { "@context": "https://schema.org", "@graph": [
    { "@type": "BreadcrumbList", itemListElement: [[SITE_NAME, "/"], [p.category.name, `/c/${p.category.slug}`], [p.name, `/p/${p.slug}`]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })) },
    stay ? { "@type": "Accommodation", ...about, occupancy: { "@type": "QuantitativeValue", maxValue: p.guests } }
      : { "@type": "Product", ...about, ...(p.priceKobo > 0 && { offers: { "@type": "Offer", url, priceCurrency: "NGN", price: p.priceKobo / 100, availability: `https://schema.org/${p.quantity ? "InStock" : "OutOfStock"}`, itemCondition: `https://schema.org/${p.condition === "new" ? "NewCondition" : "UsedCondition"}` } }) },
  ] };
  if (stay) return <><JsonLd data={data} /><StayView p={p} /></>;
  const related = (await publicProducts({ categoryId: p.categoryId, limit: 5 })).filter((r) => r.id !== p.id).slice(0, 4);
  const wa = whatsappLink(`Hello Senator Prime Ventures, I am asking about: ${p.name} (${priceLabel(p.priceKobo)}). ${siteUrl()}/p/${p.slug}`);
  const line = p.category.sellingMode === "buy" && p.quantity > 0 && p.priceKobo > 0 ? { id: p.id, name: p.name, priceKobo: p.priceKobo, image: sized(p.images[0], 200), max: p.quantity } : null;
  const details = p.category.fields.filter((f) => p.attributes[f.key]);
  return (
    <main className="wrap sec enter">
      <JsonLd data={data} />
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
