import { notFound } from "next/navigation";
import { payDemo } from "@/app/(store)/actions";
import { mockAllowed } from "@/lib/paystack";

export default async function Mock({ searchParams }: { searchParams: Promise<{ reference?: string; k?: string }> }) {
  if (!mockAllowed()) notFound();
  const { reference, k } = await searchParams;
  return <main className="wrap sec narrow"><form action={payDemo} className="box"><h1>Demo payment</h1><p className="muted">Paystack is not connected here. No money moves.</p><input type="hidden" name="reference" value={reference ?? ""} /><input type="hidden" name="k" value={k ?? ""} /><button className="btn">Complete demo payment</button></form></main>;
}
export const metadata = { title: "Demo payment", robots: { index: false } };
