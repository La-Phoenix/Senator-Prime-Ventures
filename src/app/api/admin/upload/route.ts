import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/adminAuth";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "@/lib/constants";
import { cloudinaryConfigured, saveLocal, signUpload, sniff } from "@/lib/storage";

const error = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const sameOrigin = (req: Request) => {
  const origin = req.headers.get("origin");
  return !origin || new URL(origin).host === req.headers.get("host");
};

/** GET returns where the browser should upload: signed Cloudinary details, or this route in development. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return error("Please sign in again.", 401);
  const kind = new URL(req.url).searchParams.get("kind") === "video" ? "video" : "image";
  if (cloudinaryConfigured()) return NextResponse.json(signUpload(kind));
  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_LOCAL_UPLOADS) return error("Uploads are not set up. Add the Cloudinary keys.", 503);
  return NextResponse.json({ url: "/api/admin/upload", fields: {} });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return error("Please sign in again.", 401);
  if (!sameOrigin(req)) return error("Cross-site uploads are not allowed.", 403);
  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_LOCAL_UPLOADS) return error("Local uploads are off in production.", 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_VIDEO_BYTES + 1024 * 1024) return error("That file is too large.", 413);
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return error("Choose a file to upload.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return error("Use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video.");
  if (bytes.length > (type.kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES)) return error(type.kind === "image" ? "Photos must be under 8 MB." : "Videos must be under 50 MB.", 413);
  return NextResponse.json({ secure_url: await saveLocal(bytes, type.ext) });
}
