import { promises as fs } from "node:fs";
import { PHOTO_NAME, localPhotoPath } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/** Serves photos kept on disk in local development. In production they come from Supabase Storage. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!PHOTO_NAME.test(name)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(localPhotoPath(name));
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
