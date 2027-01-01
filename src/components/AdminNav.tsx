"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Only finished sections are listed, so nothing in the menu is a dead end.
const LINKS = [["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/categories", "Categories"], ["/admin/products", "Products"], ["/admin/showroom", "Showroom"], ["/admin/delivery", "Delivery"]];

export function AdminNav() {
  const path = usePathname();
  // On a phone the tabs scroll sideways, so keep the current one in view.
  useEffect(() => { document.querySelector('.side-nav [aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" }); }, [path]);
  return <>{LINKS.map(([href, label]) => {
    const on = href === "/admin" ? path === href : path.startsWith(href);
    return <Link key={href} href={href} aria-current={on ? "page" : undefined}>{label}</Link>;
  })}</>;
}
