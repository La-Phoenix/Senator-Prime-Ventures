import Link from "next/link";
import { notFound } from "next/navigation";
import { untagScene } from "@/app/admin/actions";
import { TagPlacer } from "@/components/TagPlacer";
import { requireAdmin } from "@/lib/adminAuth";
import { listProducts } from "@/lib/catalog";
import { listScenes } from "@/lib/showroom";

export default async function Scene({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const [scenes, products] = await Promise.all([listScenes(false), listProducts()]);
  const scene = scenes.find((s) => s.id === id);
  if (!scene) notFound();
  return (
    <>
      <Link href="/admin/showroom">← Showroom</Link><h1>{scene.name}</h1>
      <section className="box">
        {products.length ? <TagPlacer sceneId={scene.id} image={scene.image} name={scene.name} products={products.map((p) => ({ id: p.id, name: p.status === "published" ? p.name : `${p.name} (draft)` }))} tags={scene.tags} />
          : <p>Add a product first. <Link href="/admin/products/new">Add a product</Link></p>}
      </section>
      <section className="box" aria-label="Marked products">
        {!scene.tags.length && <p className="muted">Nothing marked yet.</p>}
        {scene.tags.map((t, i) => (
          <div className="line" key={t.id}><span className="pill">{i + 1}</span><strong className="grow">{t.name}</strong>
            <form action={untagScene}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="scene" value={scene.id} /><button className="ghost">Remove</button></form></div>
        ))}
      </section>
    </>
  );
}
