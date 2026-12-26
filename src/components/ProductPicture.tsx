import { ProductArt } from "@/components/ProductArt";
import type { ColorSwatch, Product } from "@/lib/products";

/** A product's photo, or its illustration when it has none. Fills its positioned parent. */
export function ProductPicture({
  product,
  color,
  photo = 0,
  className = "",
  artClassName = "",
  decorative = false,
  priority = false,
}: {
  product: Product;
  color: ColorSwatch;
  photo?: number;
  className?: string;
  /** Extra classes for the illustration only, e.g. padding. */
  artClassName?: string;
  /** Skip the description when the product name is right next to it. */
  decorative?: boolean;
  priority?: boolean;
}) {
  const src = product.images?.[photo] ?? product.images?.[0];
  if (src) {
    // Photos are already resized to WebP on upload, so next/image has nothing to add.
    return (
      <img
        src={src}
        alt={decorative ? "" : product.name}
        loading={priority ? "eager" : "lazy"}
        className={`absolute inset-0 h-full w-full object-cover ${className}`}
      />
    );
  }
  return (
    <ProductArt
      kind={product.kind}
      color={color.hex}
      label={decorative ? undefined : `${product.name} in ${color.name}`}
      className={`absolute inset-0 h-full w-full ${artClassName} ${className}`}
    />
  );
}
