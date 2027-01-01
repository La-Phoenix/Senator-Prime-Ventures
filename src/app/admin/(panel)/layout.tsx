import Link from "next/link";
import { logout } from "@/app/admin/actions";
import { AdminNav } from "@/components/AdminNav";
import { InstallApp } from "@/components/InstallApp";
import { InstallNudge } from "@/components/InstallNudge";
import { Seal } from "@/components/Seal";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { requireAdmin } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export default async function Panel({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="shell">
      <aside className="side">
        <div className="side-brand"><Seal /><strong>Prime admin</strong></div>
        <nav className="side-nav" aria-label="Admin sections"><AdminNav /></nav>
        <div className="side-more">
          <Link href="/" target="_blank">View store</Link>
          <InstallApp label="Install admin app" className="signout" />
          <form action={logout}><button className="signout">Sign out</button></form>
        </div>
      </aside>
      <main className="main"><div className="row between"><span /><ThemeSwitch /></div>{children}</main>
      <InstallNudge app="the admin app" storageKey="spv-install-admin" />
    </div>
  );
}
