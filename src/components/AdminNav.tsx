"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Only finished sections are listed, so nothing in the menu is a dead end.
const LINKS = [["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/categories", "Categories"], ["/admin/products", "Products"], ["/admin/showroom", "Showroom"], ["/admin/delivery", "Delivery"]];

export function AdminNav() {
  const path = usePathname();
  return <>{LINKS.map(([href, label]) => {
    const on = href === "/admin" ? path === href : path.startsWith(href);
    return <Link key={href} href={href} aria-current={on ? "page" : undefined}>{label}</Link>;
  })}</>;
}
