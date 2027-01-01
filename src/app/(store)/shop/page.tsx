import { Listing, toSort } from "@/components/Listing";
import { publicProducts } from "@/lib/store";

export const metadata = { title: "Shop everything" };
export default async function Shop({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const sort = toSort((await searchParams).sort);
  return <Listing title="Everything" base="/shop" sort={sort} products={await publicProducts({ sort })} />;
}
