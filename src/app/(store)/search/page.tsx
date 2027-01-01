import { Listing, toSort } from "@/components/Listing";
import { publicProducts } from "@/lib/store";

export const metadata = { title: "Search", robots: { index: false } };
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const query = await searchParams;
  const q = String(query.q ?? "").trim().slice(0, 60), sort = toSort(query.sort);
  return (
    <>
      <form className="wrap searchbar" action="/search" role="search"><label className="field">Search the store<input name="q" defaultValue={q} placeholder="Try sofa, washer or car" maxLength={60} /></label><button className="btn">Search</button></form>
      <Listing title={q ? `Results for “${q}”` : "Everything"} base={`/search?q=${encodeURIComponent(q)}`} sort={sort} products={await publicProducts({ search: q, sort })} />
    </>
  );
}
