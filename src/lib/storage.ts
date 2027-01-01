import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type MediaKind = "image" | "video";
export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
export const FILE_NAME = /^[a-f0-9]{32}\.(jpg|png|webp|mp4|webm|mov)$/;
export const CONTENT_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };

export const cloudinaryConfigured = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** sha1 of the sorted "k=v" params joined by "&", plus the API secret (Cloudinary signed upload). */
export function cloudinarySignature(params: Record<string, string | number>, secret: string): string {
  const base = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}
export function signUpload(kind: MediaKind, now = Math.floor(Date.now() / 1000)) {
  const params = { folder: "senator-prime/products", timestamp: now, allowed_formats: kind === "image" ? "jpg,jpeg,png,webp" : "mp4,mov,webm" };
  return {
    url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${kind}/upload`,
    fields: { ...params, api_key: process.env.CLOUDINARY_API_KEY!, signature: cloudinarySignature(params, process.env.CLOUDINARY_API_SECRET!) },
  };
}

/** Identify a file by its first bytes; the browser's declared type is not trusted. */
export function sniff(b: Uint8Array): { ext: string; kind: MediaKind } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", kind: "image" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", kind: "image" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", kind: "image" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: "webm", kind: "video" };
  if (ascii(4, 8) === "ftyp") {
    const brand = ascii(8, 12);
    if (brand === "qt  ") return { ext: "mov", kind: "video" };
    if (/^(isom|iso2|mp41|mp42|avc1|M4V |dash)/.test(brand)) return { ext: "mp4", kind: "video" };
  }
  return null;
}

/** Development storage. Production uses Cloudinary because server disks there are not persistent. */
export async function saveLocal(bytes: Uint8Array, ext: string): Promise<string> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomBytes(16).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), bytes);
  return `/uploads/${name}`;
}

/** Only accept media we stored ourselves, so a form cannot point a product at an arbitrary URL. */
export function isOurMediaUrl(url: string, kind: MediaKind): boolean {
  const local = /^\/uploads\/([^/]+)$/.exec(url)?.[1];
  if (local) return FILE_NAME.test(local) && CONTENT_TYPES[local.split(".")[1]].startsWith(kind);
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  return !!cloud && url.startsWith(`https://res.cloudinary.com/${cloud}/${kind}/upload/`);
}
