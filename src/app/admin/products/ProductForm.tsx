"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { TrashIcon } from "@/components/ActionIcons";
import { saveProductAction, uploadPhotoAction } from "./actions";
import { KINDS, MAX_PHOTOS, type ProductDraft } from "@/lib/product-draft";

const INPUT = "studio-input mt-1";
/** For boxes in a row, which have no label above them. */
const ROW_INPUT = "studio-input min-w-0";

function Field({ label, hint, lang, children }: { label: string; hint?: string; lang?: string; children: ReactNode }) {
  return (
    <label className="block" lang={lang}>
      <span lang="en" className="text-sm font-medium">
        {label} {hint && <span className="font-normal text-ink-soft">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

/** An English box with its Greek one beside it, or below it on phones. */
const Pair = ({ children }: { children: ReactNode }) => <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">{children}</div>;

function Card({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="studio-card">
      <h2 className="font-display text-2xl">{title}</h2>
      {intro && <p className="mt-1 text-sm text-ink-soft">{intro}</p>}
      <div className="mt-4 space-y-5">{children}</div>
    </section>
  );
}

/** Asks before leaving with unsaved changes, by closing the tab or following a link in the studio. */
function useLeaveWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank" || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      if (!confirm("Leave without saving? Your changes to this product will be lost.")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    // Capturing, so this runs before Next.js follows the link.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);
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
  const [dropping, setDropping] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(initial);
  useLeaveWarning((changed || uploading > 0) && !saving);
  const set = (patch: Partial<ProductDraft>) => setDraft((d) => ({ ...d, ...patch }));

  function text(key: "name" | "price" | "tagline" | "fiber" | "dimensions" | "shipsWithinDays" | "minDays" | "maxDays" | "hoursToMake" | "stock" | "maxPerOrder" | "nameEl" | "taglineEl" | "fiberEl" | "dimensionsEl") {
    return { name: key, value: draft[key], onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }), className: INPUT };
  }

  async function addPhotos(files: File[]) {
    if (files.length === 0 || uploading > 0) return;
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

  const full = draft.images.length >= MAX_PHOTOS;

  return (
    <form onSubmit={save} className="mt-6">
      {/* Locked while saving: the form reloads with what was stored, so anything typed meanwhile would be lost. */}
      <div inert={saving} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">
          <Card title="Photos" intro="The first photo is the main one. Without photos, the shop shows an illustration.">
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
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {draft.images.map((src, i) => (
                <li key={src}>
                  <img src={src} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-xl bg-cream object-cover" />
                  <div className="mt-1 flex items-center justify-between text-xs">
                    {i === 0 ? (
                      <span className="font-semibold text-green-dark">Main photo</span>
                    ) : (
                      <button type="button" className="py-2 font-medium text-accent hover:underline" onClick={() => set({ images: [src, ...draft.images.filter((u) => u !== src)] })}>
                        Make main
                      </button>
                    )}
                    <button type="button" aria-label={`Remove photo ${i + 1}`} title="Remove" className="icon-btn -mr-2" onClick={() => set({ images: draft.images.filter((u) => u !== src) })}>
                      <TrashIcon />
                    </button>
                  </div>
                </li>
              ))}
              {!full && (
                <li className={draft.images.length ? "" : "col-span-full"}>
                  <button
                    type="button"
                    disabled={uploading > 0}
                    onClick={() => fileInput.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDropping(true); }}
                    onDragLeave={() => setDropping(false)}
                    onDrop={(e) => { e.preventDefault(); setDropping(false); void addPhotos([...e.dataTransfer.files]); }}
                    className={`grid w-full place-content-center gap-1 rounded-xl border-[1.5px] border-dashed p-3 text-center text-sm transition hover:border-accent hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-wait ${draft.images.length ? "aspect-square" : "py-9"} ${dropping ? "border-accent bg-accent/10" : "border-oat-dark"}`}
                  >
                    <span className="font-medium text-accent">{uploading > 0 ? `Uploading… ${uploading} left` : "Add photos"}</span>
                    {uploading === 0 && <span className="hidden text-xs text-ink-soft sm:block">or drop them here</span>}
                  </button>
                </li>
              )}
            </ul>
            {photoError && <p role="alert" className="text-sm font-medium text-magenta-deep">{photoError}</p>}
          </Card>

          <Card title="Name and texts" intro="Greek boxes are for the Greek shop. Any you leave empty show the English there.">
            <Pair>
              <Field label="Name"><input {...text("name")} required maxLength={80} /></Field>
              <Field label="Name in Greek" lang="el"><input {...text("nameEl")} maxLength={80} /></Field>
            </Pair>
            <Pair>
              <Field label="Short line" hint="optional"><input {...text("tagline")} maxLength={120} /></Field>
              <Field label="Short line in Greek" lang="el"><input {...text("taglineEl")} maxLength={120} /></Field>
            </Pair>
            <Pair>
              <Field label="Description">
                <textarea className={INPUT} name="description" rows={6} required maxLength={3000} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
              </Field>
              <Field label="Description in Greek" lang="el">
                <textarea className={INPUT} name="descriptionEl" rows={6} maxLength={3000} value={draft.descriptionEl} onChange={(e) => set({ descriptionEl: e.target.value })} />
              </Field>
            </Pair>
          </Card>

          <Card title="Colours">
            <ul className="space-y-3">
              {draft.colors.map((c, i) => {
                const update = (patch: Partial<typeof c>) => set({ colors: draft.colors.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
                return (
                  <li key={i} className="flex items-center gap-2 sm:gap-3">
                    <input type="color" aria-label={`Colour ${i + 1}`} value={c.hex} onChange={(e) => update({ hex: e.target.value })} className="h-11 w-12 shrink-0 cursor-pointer rounded-lg border border-oat-dark bg-white p-1" />
                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2 sm:gap-3">
                      <input aria-label={`Colour ${i + 1} name`} placeholder="Name, e.g. Sage" required maxLength={40} value={c.name} onChange={(e) => update({ name: e.target.value })} className={ROW_INPUT} />
                      <input lang="el" aria-label={`Colour ${i + 1} name in Greek`} placeholder="Name in Greek" maxLength={40} value={c.nameEl} onChange={(e) => update({ nameEl: e.target.value })} className={ROW_INPUT} />
                    </div>
                    <button type="button" aria-label={`Remove colour ${i + 1}`} title="Remove" disabled={draft.colors.length === 1} onClick={() => set({ colors: draft.colors.filter((_, n) => n !== i) })} className="icon-btn disabled:pointer-events-none disabled:opacity-30">
                      <TrashIcon />
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="btn-secondary px-3 py-2" onClick={() => set({ colors: [...draft.colors, { id: "", name: "", nameEl: "", hex: "#ffa2dc" }] })}>
              Add a colour
            </button>
          </Card>

          <Card title="Sizes" intro="Leave this empty if it comes in one size.">
            {draft.sizes.length > 0 && (
              <ul className="space-y-4 sm:space-y-3">
                {draft.sizes.map((s, i) => {
                  const update = (patch: Partial<typeof s>) => set({ sizes: draft.sizes.map((x, n) => (n === i ? { ...x, ...patch } : x)) });
                  return (
                    <li key={i} className="flex items-start gap-2 border-b border-oat pb-4 last:border-0 last:pb-0 sm:gap-3 sm:border-0 sm:pb-0">
                      <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)_5.5rem] sm:gap-3">
                        <input aria-label={`Size ${i + 1} name`} placeholder="Size" required maxLength={30} value={s.label} onChange={(e) => update({ label: e.target.value })} className={ROW_INPUT} />
                        <input aria-label={`Size ${i + 1} fit`} placeholder="Fit, e.g. Bust 87–92 cm" maxLength={80} value={s.fit} onChange={(e) => update({ fit: e.target.value })} className={`${ROW_INPUT} max-sm:col-span-2 max-sm:row-start-2`} />
                        <input lang="el" aria-label={`Size ${i + 1} fit in Greek`} placeholder="Fit in Greek" maxLength={80} value={s.fitEl} onChange={(e) => update({ fitEl: e.target.value })} className={`${ROW_INPUT} max-sm:col-span-2 max-sm:row-start-3`} />
                        <input aria-label={`Size ${i + 1} extra price in €`} placeholder="Extra €" inputMode="decimal" value={s.extra} onChange={(e) => update({ extra: e.target.value })} className={ROW_INPUT} />
                      </div>
                      <button type="button" aria-label={`Remove size ${i + 1}`} title="Remove" onClick={() => set({ sizes: draft.sizes.filter((_, n) => n !== i) })} className="icon-btn">
                        <TrashIcon />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <button type="button" className="btn-secondary px-3 py-2" onClick={() => set({ sizes: [...draft.sizes, { id: "", label: "", fit: "", fitEl: "", extra: "" }] })}>
              Add a size
            </button>
          </Card>

          <Card title="Yarn and care" intro="All optional.">
            <Pair>
              <Field label="Yarn"><input {...text("fiber")} maxLength={160} placeholder="e.g. 100% organic cotton" /></Field>
              <Field label="Yarn in Greek" lang="el"><input {...text("fiberEl")} maxLength={160} /></Field>
            </Pair>
            <Pair>
              <Field label="Measurements"><input {...text("dimensions")} maxLength={120} placeholder="e.g. 18 × 18 cm" /></Field>
              <Field label="Measurements in Greek" lang="el"><input {...text("dimensionsEl")} maxLength={120} /></Field>
            </Pair>
            <Pair>
              <Field label="Care" hint="one per line">
                <textarea className={INPUT} name="care" rows={5} maxLength={1500} value={draft.care} onChange={(e) => set({ care: e.target.value })} />
              </Field>
              <Field label="Care in Greek" hint="one per line" lang="el">
                <textarea className={INPUT} name="careEl" rows={5} maxLength={1500} value={draft.careEl} onChange={(e) => set({ careEl: e.target.value })} />
              </Field>
            </Pair>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card title="In the shop">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm">
              <input type="checkbox" name="visible" checked={!draft.hidden} onChange={(e) => set({ hidden: !e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-accent" />
              <span>
                <span className="block font-medium">Show this product</span>
                <span className="block text-ink-soft">{draft.hidden ? "Hidden: customers can't see or buy it." : "Customers can see and buy it."}</span>
              </span>
            </label>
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
          </Card>

          <Card title="Stock and making">
            <fieldset className="space-y-2.5 text-sm">
              <legend className="sr-only">How it&apos;s sold</legend>
              {([["ready-to-ship", "Ready to ship"], ["made-to-order", "Made to order"]] as const).map(([value, label]) => (
                <label key={value} className="flex cursor-pointer items-center gap-2.5 font-medium">
                  <input type="radio" name="availability" value={value} checked={draft.availability === value} onChange={() => set({ availability: value })} className="h-4 w-4 accent-accent" />
                  {label}
                </label>
              ))}
            </fieldset>
            <div>
              <Field label={madeToOrder ? "How many you can take on" : "In stock"}><input {...text("stock")} required inputMode="numeric" /></Field>
              <p className="mt-1.5 text-xs text-ink-soft">
                Goes down by itself with each paid order. At 0 it shows as sold out. If you cancel or refund an order, add the pieces back here.
              </p>
            </div>
            {madeToOrder ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Days, from"><input {...text("minDays")} required inputMode="numeric" /></Field>
                <Field label="Days, to"><input {...text("maxDays")} required inputMode="numeric" /></Field>
              </div>
            ) : (
              <Field label="Ships within" hint="days"><input {...text("shipsWithinDays")} required inputMode="numeric" /></Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Hours to make"><input {...text("hoursToMake")} required inputMode="decimal" placeholder="4.5" /></Field>
              <Field label="Most per order"><input {...text("maxPerOrder")} required inputMode="numeric" /></Field>
            </div>
          </Card>
        </div>
      </div>

      {/* Always in reach, however long the form gets. Sits on top of the bottom tabs on phones. */}
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 -mx-5 mt-6 border-t border-oat bg-white px-5 py-3 lg:bottom-0 lg:mx-0 lg:rounded-t-xl lg:border-x">
        <div className="flex items-center justify-between gap-4">
          {error ? (
            <p role="alert" className="min-w-0 text-sm font-medium text-magenta-deep">{error}</p>
          ) : (
            <p role="status" className="min-w-0 text-sm text-ink-soft">
              {changed ? "You have unsaved changes" : notice ? <span className="font-medium text-green-dark">{notice}</span> : id ? "No changes to save" : "Fill in the details, then add it"}
            </p>
          )}
          <button className="btn-primary shrink-0" disabled={saving || uploading > 0 || (id !== null && !changed)}>
            {saving ? "Saving…" : uploading > 0 ? "Waiting for photos…" : id ? "Save changes" : "Add product"}
          </button>
        </div>
      </div>
    </form>
  );
}
