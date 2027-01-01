import { pageMeta } from "@/lib/seo";
import { Listing, toSort } from "@/components/Listing";
import { publicProducts } from "@/lib/store";

export const metadata = pageMeta({ title: "Shop everything", path: "/shop", description: "Browse everything from Senator Prime Ventures in Nigeria, with photos and prices." });
export default async function Shop({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const sort = toSort((await searchParams).sort);
  return <Listing title="Everything" base="/shop" sort={sort} products={await publicProducts({ sort })} />;
}
