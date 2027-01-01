import { CheckoutForm } from "@/components/CheckoutForm";
export const metadata = { title: "Checkout", robots: { index: false } };
export default function Checkout() {
  return <main className="wrap sec narrow enter"><div className="stack"><h1>Checkout</h1><p className="muted">No account needed. One page, then pay securely.</p><CheckoutForm /></div></main>;
}
