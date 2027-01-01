import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/Notice";
import { ProductForm } from "@/components/ProductForm";
import { StayCalendarAdmin } from "@/components/StayCalendarAdmin";
import { requireAdmin } from "@/lib/adminAuth";
import { getProduct, listCategories } from "@/lib/catalog";

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ notice?: string }> }) {
  await requireAdmin();
  const [product, categories] = await Promise.all([getProduct(Number((await params).id) || 0), listCategories()]);
  if (!product) notFound();
  const { notice } = await searchParams;
  const stay = categories.find((c) => c.id === product.categoryId)?.sellingMode === "stay";
  return <><Link href="/admin/products">← All products</Link><div className="row between"><h1>{product.name}</h1>{product.status === "published" && <a className="ghost" href={`/p/${product.slug}`} target="_blank" rel="noreferrer">View in store</a>}</div><Notice text={notice} /><ProductForm categories={categories} product={product} />{stay && <StayCalendarAdmin id={product.id} linked={!!product.calendarUrl} syncedAt={product.calendarSyncedAt} />}</>;
}
