import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";
import { listCategories, listProducts } from "@/lib/catalog";
import { listOrders } from "@/lib/orders";

export default async function Overview() {
  await requireAdmin();
  const [categories, products, orders] = await Promise.all([listCategories(), listProducts(), listOrders("new")]);
  const tiles: [string, string, number][] = [
    ["/admin/orders", "New orders and bookings", orders.filter((o) => o.payment === "paid" || (o.stayFrom && o.totalKobo === 0)).length],
    ["/admin/products", "Published products", products.filter((p) => p.status === "published").length],
    ["/admin/products", "Drafts", products.filter((p) => p.status === "draft").length],
    ["/admin/products", "Out of stock", products.filter((p) => p.quantity === 0).length],
    ["/admin/categories", "Categories", categories.length],
  ];
  return (
    <>
      <h1>Overview</h1>
      <div className="tiles">{tiles.map(([href, label, n]) => <Link key={label} href={href} className="box"><span className="muted">{label}</span><strong style={{ fontSize: 38 }}>{n}</strong></Link>)}</div>
      <div className="row"><Link className="btn" href="/admin/products/new">Add a product</Link><Link className="ghost" href="/admin/categories">Manage categories</Link></div>
    </>
  );
}
