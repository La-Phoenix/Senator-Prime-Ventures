/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { BagButton, BagDrawer } from "@/components/Bag";
import { InstallApp } from "@/components/InstallApp";
import { InstallNudge } from "@/components/InstallNudge";
import { Seal } from "@/components/Seal";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { Ticker } from "@/components/Ticker";
import { visibleCategories } from "@/lib/store";
import { HELLO, whatsappLink } from "@/lib/whatsapp";
import "./store.css";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const categories = await visibleCategories();
  const wa = whatsappLink(HELLO);
  // Only things that are true of the store today; categories come from the admin.
  const highlights = [
    { text: "Track an order or get your receipt →", href: "/track" },
    ...categories.map((c) => ({ text: c.sellingMode === "stay" ? `Book a stay: ${c.name}` : `Shop ${c.name.toLowerCase()}`, href: `/c/${c.slug}` })),
    { text: "Pay securely with Paystack", href: "/shop" },
    { text: "Chat with us on WhatsApp", href: wa },
  ];
  return (
    <div className="store">
      <Ticker items={highlights} />
      <header className="hd">
        <div className="wrap hd-row">
          <Link href="/" className="brand"><Seal /><span>SENATOR<small>PRIME VENTURES</small></span></Link>
          <nav className="cats" aria-label="Categories"><Link href="/shop">All</Link>{categories.map((c) => <Link key={c.id} href={`/c/${c.slug}`}>{c.name}</Link>)}</nav>
          <form className="find" action="/search" role="search"><input name="q" aria-label="Search the store" placeholder="Search" maxLength={60} /><button aria-label="Search">→</button></form>
          <div className="wide"><ThemeSwitch /></div>
          <BagButton className="ghost bag-wide" />
        </div>
      </header>
      {children}
      <footer className="ft">
        <div className="wrap ft-row">
          <div className="ft-logo"><img src="/brand/logo.png" alt="Senator Prime Ventures" /></div>
          <div className="stack"><strong>Shop</strong>{categories.map((c) => <Link key={c.id} href={`/c/${c.slug}`}>{c.name}</Link>)}</div>
          <div className="stack"><strong>Help</strong><Link href="/track">Track your order</Link><Link href="/#receipts">Your receipts</Link><a href={wa} target="_blank" rel="noreferrer">WhatsApp +234 815 076 8858</a><InstallApp label="Install our app" className="ghost light" /><ThemeSwitch /></div>
        </div>
      </footer>
      <a className="fab" href={wa} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">Chat</a>
      <nav className="tabbar" aria-label="Main"><Link href="/">Home</Link><Link href="/shop">Shop</Link><Link href="/search">Search</Link><BagButton className="" /><Link href="/track">Track</Link></nav>
      <BagDrawer />
      <InstallNudge app="our app" storageKey="spv-install-store" />
    </div>
  );
}
