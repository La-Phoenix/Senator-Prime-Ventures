import { notFound } from "next/navigation";
import { Listing, toSort } from "@/components/Listing";
import { publicProducts, visibleCategories } from "@/lib/store";

export default async function Category({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string; pick?: string }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = (await visibleCategories()).find((c) => c.slug === slug);
  if (!category) notFound();
  const sort = toSort(query.sort);
  const pick = /^[a-z0-9-]+$/.test(query.pick ?? "") ? query.pick : undefined;
  return <Listing title={category.name} base={`/c/${slug}`} sort={sort} pick={pick} products={await publicProducts({ categoryId: category.id, sort })} />;
}
