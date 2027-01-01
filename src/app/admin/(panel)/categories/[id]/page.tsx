import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/CategoryForm";
import { requireAdmin } from "@/lib/adminAuth";
import { getCategory } from "@/lib/catalog";

export default async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const category = await getCategory(Number((await params).id) || 0);
  if (!category) notFound();
  return <><Link href="/admin/categories">← All categories</Link><h1>Edit {category.name}</h1><section className="box"><CategoryForm category={category} /></section></>;
}
