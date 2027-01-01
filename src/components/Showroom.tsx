/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { sized } from "@/lib/media";
import { priceLabel } from "@/lib/money";
import type { listScenes } from "@/lib/showroom";

export function Showroom({ scenes }: { scenes: Awaited<ReturnType<typeof listScenes>> }) {
  return (
    <div className={scenes.length === 1 ? "showroom one" : "showroom"}>
      {scenes.map((s) => (
        <figure className="scene" key={s.id}>
          <img src={sized(s.image, 1200)} alt={s.name} loading="lazy" />
          <figcaption>{s.name}</figcaption>
          {s.tags.map((t) => (
            <Link key={t.id} className={t.x > 60 ? "hot flip" : "hot"} style={{ left: `${t.x}%`, top: `${t.y}%` }} href={`/c/${t.categorySlug}?pick=${t.slug}`} aria-label={`See ${t.name} in ${t.category}`}>
              <i>+</i><span><b>{t.name}</b>{priceLabel(t.priceKobo)}</span>
            </Link>
          ))}
        </figure>
      ))}
    </div>
  );
}
