"use client";

import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { saveProductAction, uploadPhotoAction } from "./actions";
import { KINDS, MAX_PHOTOS, type ProductDraft } from "@/lib/product-draft";

const INPUT =
  "mt-1 w-full rounded-xl border border-oat-dark bg-white px-3 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">
        {label} {hint && <span className="font-normal text-ink-soft">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

function Card({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-oat bg-white p-6">
      <h2 className="font-display text-2xl">{title}</h2>
      {intro && <p className="mt-1 text-sm text-ink-soft">{intro}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/** Shrink a photo in the browser: phone photos are often too big to send as they are. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // behind transparent PNGs
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not convert"))), "image/jpeg", 0.88),
  );
}

export function ProductForm({ id, initial, notice }: { id: string | null; initial: ProductDraft; notice?: string | null }) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  const [saving, startSaving] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<ProductDraft>) => setDraft((d) => ({ ...d, ...patch }));

  function text(key: "name" | "price" | "tagline" | "fiber" | "dimensions" | "shipsWithinDays" | "minDays" | "maxDays" | "hoursToMake" | "stock" | "maxPerOrder" | "nameEl" | "taglineEl" | "fiberEl" | "dimensionsEl") {
    return { name: key, value: draft[key], onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }), className: INPUT };
  }

  async function addPhotos(files: File[]) {
    setPhotoError(null);
    const room = MAX_PHOTOS - draft.images.length;
    if (files.length > room) setPhotoError(`Up to ${MAX_PHOTOS} photos per product, so only the first ${room} were added.`);
    const batch = files.slice(0, room);
    setUploading(batch.length);
    for (const file of batch) {
      try {
        const body = new FormData();
        body.set("photo", await shrink(file), "photo.jpg");
        const result = await uploadPhotoAction(body);
        if ("url" in result) setDraft((d) => ({ ...d, images: [...d.images, result.url] }));
        else setPhotoError(`${file.name}: ${result.error}`);
      } catch {
        setPhotoError(`${file.name} couldn't be uploaded. Use a JPG, PNG or WebP photo and check your connection.`);
      }
      setUploading((n) => n - 1);
    }
  }

  function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startSaving(async () => {
      try {
        const result = await saveProductAction(id, draft, draft.stock.trim() !== initial.stock);
        if (result?.error) setError(result.error);
      } catch (err) {
        // Next.js signals the redirect after a successful save by throwing.
        if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw err;
        setError("The product couldn't be saved. Check your connection and try again.");
      }
    });
  }

  const madeToOrder = draft.availability === "made-to-order";

  return (
    <form onSubmit={save} className="mt-8 space-y-6">
      {notice && !error && !saving && (
        <p role="status" className="rounded-2xl border border-green/30 bg-green/10 p-4 text-sm text-green-dark">{notice}</p>
      )}

      <Card title="Photos" intro="The first photo is the main one. Without photos, the shop shows an illustration.">
        {draft.images.length > 0 && (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {draft.images.map((src, i) => (
              <li key={src}>
                <img src={src} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-2xl bg-cream object-cover" />
                <div className="mt-2 flex justify-between text-xs">
                  {i === 0 ? (
                    <span className="font-semibold text-green-dark">Main photo</span>
                  ) : (
                    <button type="button" className="font-medium text-accent hover:underline" onClick={() => set({ images: [src, ...draft.images.filter((u) => u !== src)] })}>
                      Make main
                    </button>
                  )}
                  <button type="button" aria-label={`Remove photo ${i + 1}`} className="text-ink-soft hover:underline" onClick={() => set({ images: draft.images.filter((u) => u !== src) })}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          aria-label="Choose photos"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = ""; // so the same photo can be picked again
            void addPhotos(files);
          }}
        />
        <button type="button" className="btn-secondary" disabled={uploading > 0 || draft.images.length >= MAX_PHOTOS} onClick={() => fileInput.current?.click()}>
          {uploading > 0 ? `Uploading… ${uploading} left` : "Upload photos"}
        </button>
        {photoError && <p role="alert" className="text-sm text-accent-dark">{photoError}</p>}
      </Card>

      <Card title="Basics">
        <Field label="Name"><input {...text("name")} required maxLength={80} /></Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Price in €"><input {...text("price")} required inputMode="decimal" placeholder="25.00" /></Field>
          <Field label="Category">
            <select className={INPUT} name="category" value={draft.category} onChange={(e) => set({ category: e.target.value as ProductDraft["category"] })}>
              <option value="accessories">Accessories</option>
              <option value="wearables">Wearables</option>
            </select>
          </Field>
          <Field label="Illustration" hint="if no photo">
            <select className={INPUT} name="kind" value={draft.kind} onChange={(e) => set({ kind: e.target.value as ProductDraft["kind"] })}>
              {Object.entries(KINDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Short line" hint="optional, shown under the name"><input {...text("tagline")} maxLength={120} /></Field>
        <Field label="Description">
          <textarea className={INPUT} name="description" rows={5} required maxLength={3000} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
      </Card>

      <Card title="Colours" intro="The second box is the Greek name.">
        {draft.colors.map((c, i) => {
          const update = (patch: Partial<typeof c>) => set({ colors: draft.colors.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
          return (
            <div key={i} className="flex items-center gap-3">
              <input type="color" aria-label={`Colour ${i + 1}`} value={c.hex} onChange={(e) => update({ hex: e.target.value })} className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-oat-dark bg-white p-1" />
              <input aria-label={`Colour ${i + 1} name`} placeholder="Name, e.g. Sage" required maxLength={40} value={c.name} onChange={(e) => update({ name: e.target.value })} className={`${INPUT} mt-0! min-w-0`} />
              <input lang="el" aria-label={`Colour ${i + 1} name in Greek`} placeholder="Ελληνικά" maxLength={40} value={c.nameEl} onChange={(e) => update({ nameEl: e.target.value })} className={`${INPUT} mt-0! min-w-0`} />
              <button type="button" aria-label={`Remove colour ${i + 1}`} disabled={draft.colors.length === 1} onClick={() => set({ colors: draft.colors.filter((_, n) => n !== i) })} className="shrink-0 text-sm text-ink-soft hover:underline disabled:opacity-40">
                Remove
              </button>
            </div>
          );
        })}
        <button type="button" className="text-sm font-medium text-accent hover:underline" onClick={() => set({ colors: [...draft.colors, { id: "", name: "", nameEl: "", hex: "#ffa2dc" }] })}>
          + Add a colour
        </button>
      </Card>

      <Card title="Sizes" intro="Leave this empty if it comes in one size. The Greek box is for the fit.">
        {draft.sizes.map((s, i) => {
          const update = (patch: Partial<typeof s>) => set({ sizes: draft.sizes.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
          return (
            <div key={i} className="grid grid-cols-2 items-center gap-3 border-b border-oat pb-4 sm:grid-cols-[1fr_2fr_2fr_1fr_auto] sm:border-0 sm:pb-0">
              <input aria-label={`Size ${i + 1} name`} placeholder="Size, e.g. M" required maxLength={30} value={s.label} onChange={(e) => update({ label: e.target.value })} className={`${INPUT} mt-0!`} />
              <input aria-label={`Size ${i + 1} fit`} placeholder="Fit, e.g. Bust 87–92 cm" maxLength={80} value={s.fit} onChange={(e) => update({ fit: e.target.value })} className={`${INPUT} mt-0!`} />
              <input lang="el" aria-label={`Size ${i + 1} fit in Greek`} placeholder="Ελληνικά" maxLength={80} value={s.fitEl} onChange={(e) => update({ fitEl: e.target.value })} className={`${INPUT} mt-0!`} />
              <input aria-label={`Size ${i + 1} extra price in €`} placeholder="Extra €" inputMode="decimal" value={s.extra} onChange={(e) => update({ extra: e.target.value })} className={`${INPUT} mt-0!`} />
              <button type="button" aria-label={`Remove size ${i + 1}`} onClick={() => set({ sizes: draft.sizes.filter((_, n) => n !== i) })} className="text-sm text-ink-soft hover:underline">
                Remove
              </button>
            </div>
          );
        })}
        <button type="button" className="text-sm font-medium text-accent hover:underline" onClick={() => set({ sizes: [...draft.sizes, { id: "", label: "", fit: "", fitEl: "", extra: "" }] })}>
          + Add a size
        </button>
      </Card>

      <Card title="Stock & making">
        <div className="flex flex-wrap gap-5 text-sm">
          {([["ready-to-ship", "Ready to ship"], ["made-to-order", "Made to order"]] as const).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 font-medium">
              <input type="radio" name="availability" value={value} checked={draft.availability === value} onChange={() => set({ availability: value })} className="accent-[#7a4ff0]" />
              {label}
            </label>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {madeToOrder ? (
            <>
              <Field label="Making days, from"><input {...text("minDays")} required inputMode="numeric" /></Field>
              <Field label="to"><input {...text("maxDays")} required inputMode="numeric" /></Field>
            </>
          ) : (
            <Field label="Ships within" hint="days"><input {...text("shipsWithinDays")} required inputMode="numeric" /></Field>
          )}
          <Field label="Hours to make"><input {...text("hoursToMake")} required inputMode="decimal" placeholder="e.g. 4.5" /></Field>
          <Field label={madeToOrder ? "How many you can take on" : "In stock"}><input {...text("stock")} required inputMode="numeric" /></Field>
          <Field label="Most per order"><input {...text("maxPerOrder")} required inputMode="numeric" /></Field>
        </div>
        <p className="text-xs text-ink-soft">{madeToOrder
            ? "This goes down by itself with each paid order. At 0 the product shows as sold out, so raise it when you can take on more."
            : "This goes down by itself with each paid order. At 0 the product shows as sold out."}{" "}
          If you cancel or refund an order, add the pieces back here.</p>
      </Card>

      <Card title="Yarn & care" intro="Optional.">
        <Field label="Yarn"><input {...text("fiber")} maxLength={160} placeholder="e.g. 100% organic cotton" /></Field>
        <Field label="Measurements"><input {...text("dimensions")} maxLength={120} placeholder="e.g. 18 × 18 cm" /></Field>
        <Field label="Care" hint="one instruction per line">
          <textarea className={INPUT} name="care" rows={3} maxLength={1500} value={draft.care} onChange={(e) => set({ care: e.target.value })} />
        </Field>
      </Card>

      <Card title="Greek texts" intro="For the Greek version of the shop. Anything you leave empty shows in English there.">
        <div lang="el" className="space-y-5">
          <Field label="Name in Greek"><input {...text("nameEl")} maxLength={80} /></Field>
          <Field label="Short line in Greek"><input {...text("taglineEl")} maxLength={120} /></Field>
          <Field label="Description in Greek">
            <textarea className={INPUT} name="descriptionEl" rows={5} maxLength={3000} value={draft.descriptionEl} onChange={(e) => set({ descriptionEl: e.target.value })} />
          </Field>
          <Field label="Yarn in Greek"><input {...text("fiberEl")} maxLength={160} /></Field>
          <Field label="Measurements in Greek"><input {...text("dimensionsEl")} maxLength={120} /></Field>
          <Field label="Care in Greek" hint="one instruction per line">
            <textarea className={INPUT} name="careEl" rows={3} maxLength={1500} value={draft.careEl} onChange={(e) => set({ careEl: e.target.value })} />
          </Field>
        </div>
      </Card>

      <label className="flex items-center gap-3 rounded-3xl border border-oat bg-white p-6 text-sm font-medium">
        <input type="checkbox" name="visible" checked={!draft.hidden} onChange={(e) => set({ hidden: !e.target.checked })} className="accent-[#7a4ff0]" />
        Show this product in the shop
      </label>

      {error && <p role="alert" className="rounded-2xl border border-pink bg-pink/20 p-4 text-sm">{error}</p>}
      <button className="btn-primary w-full" disabled={saving || uploading > 0}>
        {saving ? "Saving…" : uploading > 0 ? "Waiting for photos…" : id ? "Save changes" : "Add product"}
      </button>
    </form>
  );
}
