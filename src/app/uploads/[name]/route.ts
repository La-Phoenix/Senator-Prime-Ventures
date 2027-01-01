import { readFile } from "node:fs/promises";
import path from "node:path";
import { CONTENT_TYPES, FILE_NAME, UPLOAD_DIR } from "@/lib/storage";

/** Serves development uploads, with Range support so videos can seek and play in Safari. */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!FILE_NAME.test(name)) return new Response("Not found", { status: 404 });
  const data = await readFile(path.join(UPLOAD_DIR, name)).catch(() => null);
  if (!data) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = { "Content-Type": CONTENT_TYPES[name.split(".")[1]], "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable" };
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (!range) return new Response(new Uint8Array(data), { headers });
  const start = Number(range[1]), end = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.length}` } });
  return new Response(new Uint8Array(data.subarray(start, end + 1)), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${data.length}` } });
}
