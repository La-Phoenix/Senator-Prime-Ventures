import { TrackForm } from "@/components/TrackForm";
export const metadata = { title: "Track your order" };
export default async function Track({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  return <main className="wrap sec narrow enter"><TrackForm initial={String((await searchParams).no ?? "").slice(0, 12)} /></main>;
}
