/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { AmbientVideo } from "@/components/AmbientVideo";
import { Hero, type Slide } from "@/components/Hero";
import { HomeReceipts } from "@/components/HomeReceipts";
import { ProductCard } from "@/components/ProductCard";
import { Showroom } from "@/components/Showroom";
import { JsonLd } from "@/components/JsonLd";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import { sized } from "@/lib/media";
import { absolute, clip, pageMeta, SITE_NAME } from "@/lib/seo";
import { priceLabel } from "@/lib/money";
import { listScenes } from "@/lib/showroom";
import { publicProduct, publicProducts, visibleCategories } from "@/lib/store";

// Placeholder photography until the admin can manage home page slides.
const SLIDES = [
  { slug: "furniture", label: "Furniture", title: "Rooms worth coming home to", text: "Sofas, dining sets, chairs and lighting.", image: "/hero/h_furniture.jpg" },
  { slug: "appliances", label: "Appliances", title: "A kitchen that works beautifully", text: "Refrigerators, washers, televisions and more.", image: "/hero/h_appliance.jpg" },
  { slug: "automobiles", label: "Automobiles", title: "Inspect it. Reserve it. Drive it.", text: "See the car in person before you pay in full.", image: "/hero/h_car.jpg" },
  { slug: "stationery", label: "Stationery", title: "The finer tools of good work", text: "Notebooks, pens and desk essentials.", image: "/hero/h_stationery.jpg" },
];

export async function generateMetadata() {
  const names = (await visibleCategories()).map((c) => c.name.toLowerCase());
  return pageMeta({ path: "/", description: clip(`Senator Prime Ventures in Nigeria${names.length ? `: ${names.join(", ")}` : ""}. Order online with Paystack or chat with us on WhatsApp.`) });
}

const business = [
  { "@type": "WebSite", name: SITE_NAME, alternateName: "Senator Prime", url: absolute("/") },
  { "@type": "Organization", name: SITE_NAME, alternateName: "Senator Prime", url: absolute("/"), logo: absolute("/icons/icon-512.png"),
    contactPoint: { "@type": "ContactPoint", telephone: `+${WHATSAPP_NUMBER}`, contactType: "customer service", areaServed: "NG" } },
];

export default async function Home() {
  const [categories, products, scenes] = await Promise.all([visibleCategories(), publicProducts(), listScenes(true)]);
  const stays = products.filter((p) => p.sellingMode === "stay"), goods = products.filter((p) => p.sellingMode !== "stay");
  const feature = stays[0] ? await publicProduct(stays[0].slug) : undefined;
  const slides: Slide[] = SLIDES.map((s) => ({ ...s, href: categories.some((c) => c.slug === s.slug) ? `/c/${s.slug}` : "/shop" }));
  return (
    <main className="enter">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": business }} />
      <div className="wrap"><Hero slides={slides} /></div>
      {categories.length > 0 && (
        <section className="wrap sec"><div className="head"><h2>Shop by category</h2><Link className="ghost" href="/shop">See everything</Link></div>
          <div className="tiles">{categories.map((c) => {
            const photo = products.find((p) => p.categoryId === c.id)?.cover ?? SLIDES.find((s) => s.slug === c.slug)?.image;
            return <Link key={c.id} href={`/c/${c.slug}`} className="tile">{photo ? <img src={sized(photo, 500)} alt="" loading="lazy" /> : <img src="/icons/icon-512.png" alt="" loading="lazy" />}<span>{c.name}</span></Link>;
          })}</div>
        </section>
      )}
      {feature && (
        <section className="wrap sec"><div className="head"><h2>Stay with us</h2><Link className="ghost" href={`/c/${feature.category.slug}`}>{stays.length > 1 ? `See all ${stays.length} stays` : feature.category.name}</Link></div>
          <div className="film">
            {feature.video ? <AmbientVideo src={feature.video} poster={feature.images[0] && sized(feature.images[0], 1600)} /> : <img src={sized(feature.images[0], 1600)} alt="" loading="lazy" />}
            <div className="film-text"><small>{priceLabel(feature.priceKobo, "stay")}</small><h3>{feature.name}</h3><Link className="btn gold" href={`/p/${feature.slug}`}>{feature.priceKobo ? "Pick your dates" : "See the apartment"}</Link></div>
          </div>
        </section>
      )}
      {goods.length > 0 && <section className="wrap sec"><div className="head"><h2>New arrivals</h2></div><div className="grid">{goods.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div></section>}
      {scenes.length > 0 && <section className="wrap sec"><div className="head"><h2>Walk the showroom</h2><p className="muted">Tap any piece to see it with the rest of its category</p></div><Showroom scenes={scenes} /></section>}
      <HomeReceipts />
      {!products.length && <section className="wrap sec"><div className="box"><h2>New stock is on the way</h2><p className="muted">Nothing is listed yet. Message us on WhatsApp and tell us what you need.</p></div></section>}
    </main>
  );
}
