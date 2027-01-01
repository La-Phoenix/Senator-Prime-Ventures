import { pageMeta } from "@/lib/seo";
import { TrackForm } from "@/components/TrackForm";
export const metadata = pageMeta({ title: "Track your order", path: "/track", description: "Track a Senator Prime Ventures order or booking and get your receipt." });
export default async function Track({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  return <main className="wrap sec narrow enter"><TrackForm initial={String((await searchParams).no ?? "").slice(0, 12)} /></main>;
}
