import { notFound } from "next/navigation";
import { Listing, toSort } from "@/components/Listing";
import { pageMeta } from "@/lib/seo";
import { publicProducts, visibleCategories } from "@/lib/store";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = (await visibleCategories()).find((c) => c.slug === slug);
  if (!category) return {};
  return pageMeta({ title: category.name, path: `/c/${slug}`, description: `${category.name} from Senator Prime Ventures in Nigeria. See photos and prices, and order online or on WhatsApp.` });
}

export default async function Category({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string; pick?: string }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = (await visibleCategories()).find((c) => c.slug === slug);
  if (!category) notFound();
  const sort = toSort(query.sort);
  const pick = /^[a-z0-9-]+$/.test(query.pick ?? "") ? query.pick : undefined;
  return <Listing title={category.name} base={`/c/${slug}`} sort={sort} pick={pick} products={await publicProducts({ categoryId: category.id, sort })} />;
}
