import Link from "next/link";
import { ProductForm } from "@/components/ProductForm";
import { requireAdmin } from "@/lib/adminAuth";
import { listCategories } from "@/lib/catalog";

export default async function NewProduct() {
  await requireAdmin();
  const categories = await listCategories();
  return (
    <>
      <Link href="/admin/products">← All products</Link><h1>New product</h1>
      {categories.length ? <ProductForm categories={categories} /> : <p className="box">Add a category first. <Link href="/admin/categories">Go to categories</Link></p>}
    </>
  );
}
