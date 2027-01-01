import Link from "next/link";
import { logout } from "@/app/admin/actions";
import { AdminNav } from "@/components/AdminNav";
import { InstallApp } from "@/components/InstallApp";
import { Seal } from "@/components/Seal";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { requireAdmin } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export default async function Panel({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="shell">
      <aside className="side">
        <div className="row" style={{ marginBottom: 16 }}><Seal /><strong>Prime admin</strong></div>
        <AdminNav />
        <Link href="/" target="_blank">View store</Link>
        <InstallApp label="Install admin app" className="signout" />
        <form action={logout}><button className="signout">Sign out</button></form>
      </aside>
      <main className="main"><div className="row between"><span /><ThemeSwitch /></div>{children}</main>
    </div>
  );
}
