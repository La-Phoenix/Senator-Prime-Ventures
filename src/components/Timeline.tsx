import type { Status } from "@/lib/orderState";

export function Timeline({ status, paid, pickup, stay, request }: { status: Status; paid: boolean; pickup: boolean; stay?: boolean; request?: boolean }) {
  if (status === "cancelled") return <p className="error">This order was cancelled. Message us on WhatsApp if that is unexpected.</p>;
  if (request && status === "new") return <p>Request received. We will confirm your dates on WhatsApp.</p>;
  if (!paid && !request) return <p>We are waiting for your payment to be confirmed.</p>;
  const steps = stay ? [request ? "Requested" : "Booked and paid", "Confirmed", "Checked in", "Checked out"] : ["Order received and paid", "Packed", pickup ? "Ready for pickup" : "Out for delivery", pickup ? "Collected" : "Delivered"];
  const at = ["new", "packed", "out", "delivered"].indexOf(status);
  return <ol className="timeline">{steps.map((label, i) => <li key={label} className={i <= at ? "done" : ""} aria-current={i === at ? "step" : undefined}>{label}</li>)}</ol>;
}
