"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { hasAccess } from "@/lib/admin-auth";
import { getAllProducts, isOwnPhoto, productStore } from "@/lib/catalog";
import { DraftError, parseDraft } from "@/lib/product-draft";
import type { Product } from "@/lib/products";

// Returned as an error rather than a redirect, so an expired login doesn't throw away a filled-in form.
const SIGNED_OUT = "You've been signed out, or your role no longer includes products. Sign in again in another tab, then come back here and retry.";

export async function uploadPhotoAction(form: FormData): Promise<{ url: string } | { error: string }> {
  if (!(await hasAccess("products"))) return { error: SIGNED_OUT };
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "No photo was received. Please try again." };

  let webp: Buffer;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error(`Unsupported format: ${format}`);
    // Re-encoding also drops hidden details such as where the photo was taken.
    webp = await image
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch (err) {
    console.warn("[products] rejected photo", err);
    return { error: "That file couldn't be read as a photo. Use a JPG, PNG or WebP." };
  }

  try {
    return { url: await productStore().savePhoto(`${randomUUID()}.webp`, webp) };
  } catch (err) {
    console.error("[products] photo upload failed", err);
    return { error: "The photo couldn't be saved. Please try again." };
  }
}

/**
 * Create a product (`id` null) or update one. Only returns if something went wrong.
 * `stockChanged`: the maker typed a new stock number. Otherwise the live count is kept, since
 * something may have sold while the form was open.
 */
export async function saveProductAction(id: string | null, draft: unknown, stockChanged: boolean): Promise<{ error: string }> {
  if (!(await hasAccess("products"))) return { error: SIGNED_OUT };

  let product: Product;
  try {
    const all = await getAllProducts();
    const existing = id === null ? undefined : all.find((p) => p.id === id);
    if (id !== null && !existing) return { error: "This product no longer exists." };
    // "new" is the address of the add-a-product page.
    const taken = new Set(["new", ...all.flatMap((p) => [p.id, p.slug])]);
    product = parseDraft(draft, { existing, taken, isOwnPhoto });
    await productStore().save(product, { isNew: !existing, setStock: !existing || stockChanged === true });
  } catch (err) {
    if (err instanceof DraftError) return { error: err.message };
    console.error("[products] save failed", err);
    return { error: "The product couldn't be saved. Nothing was changed. Please try again." };
  }

  // The catalogue is in the root layout (for the basket), so refresh every page.
  revalidatePath("/", "layout");
  redirect(`/admin/products/${product.id}?saved=${id === null ? "new" : Date.now()}`);
}
