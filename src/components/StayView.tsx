/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { after } from "next/server";
import { AmbientVideo } from "./AmbientVideo";
import { BookingPanel } from "./BookingPanel";
import { Gallery } from "./Gallery";
import { sized } from "@/lib/media";
import { todayInLagos } from "@/lib/stayDates";
import { syncIfStale, takenRanges } from "@/lib/stays";
import type { publicProduct } from "@/lib/store";
import { siteUrl } from "@/lib/whatsapp";

export async function StayView({ p }: { p: NonNullable<Awaited<ReturnType<typeof publicProduct>>> }) {
  after(() => syncIfStale(p.id, 60));
  const taken = await takenRanges(p.id);
  const details = p.category.fields.filter((f) => p.attributes[f.key]);
  return (
    <main className="wrap sec enter stay">
      <Link href={`/c/${p.category.slug}`}>← {p.category.name}</Link>
      <header className="film">
        {p.video ? <AmbientVideo src={p.video} poster={p.images[0] && sized(p.images[0], 1600)} /> : <img src={sized(p.images[0], 1600)} alt="" fetchPriority="high" />}
        <div className="film-text"><small>{p.category.name}</small><h1>{p.name}</h1><p>Up to {p.guests} guests</p><a className="btn gold" href="#book">{p.priceKobo ? "Pick your dates" : "Choose dates and enquire"}</a></div>
      </header>
      <div className="two stay-two">
        <div className="stack">
          {p.description && <p className="lead">{p.description}</p>}
          {details.length > 0 && <dl className="specs">{details.map((f) => <div key={f.key}><dt>{f.label}</dt><dd>{p.attributes[f.key]}</dd></div>)}</dl>}
          <h2>Look around</h2>
          <Gallery name={p.name} images={p.images} video={p.video} autoPlay={false} />
        </div>
        <BookingPanel today={todayInLagos()} taken={taken} stay={{ id: p.id, name: p.name, url: `${siteUrl()}/p/${p.slug}`, priceKobo: p.priceKobo, cautionKobo: p.cautionKobo, guests: p.guests }} />
      </div>
    </main>
  );
}
