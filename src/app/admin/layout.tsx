import type { Metadata } from "next";
export const metadata: Metadata = { title: "Admin", manifest: "/admin.webmanifest", robots: { index: false }, appleWebApp: { capable: true, title: "SPV Admin" } };
export default function AdminRoot({ children }: { children: React.ReactNode }) { return children; }
