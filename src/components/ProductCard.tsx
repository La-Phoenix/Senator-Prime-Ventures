/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { SELLING_MODES } from "@/lib/constants";
import { sized } from "@/lib/media";
import { priceLabel } from "@/lib/money";
import type { PublicProduct } from "@/lib/store";

export function ProductCard({ p, picked }: { p: PublicProduct; picked?: boolean }) {
  return (
    <Link href={`/p/${p.slug}`} className={picked ? "card picked" : "card"} aria-current={picked || undefined}>
      <span className="pic">
        {p.cover && <img src={sized(p.cover, 600)} alt={p.name} loading="lazy" />}
        <span className="tag">{!p.quantity ? "Sold out" : !p.priceKobo && p.sellingMode !== "stay" ? "Ask for price" : SELLING_MODES[p.sellingMode]}</span>
        {picked && <span className="tick">✓ Your pick</span>}
      </span>
      <span className="info"><small>{p.category}</small><strong>{p.name}</strong><span className="price">{priceLabel(p.priceKobo, p.sellingMode)}</span></span>
    </Link>
  );
}
