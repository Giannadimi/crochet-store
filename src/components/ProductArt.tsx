import { useId, type ReactNode } from "react";
import type { ProductKind } from "@/lib/products";

/**
 * Illustrated stand-in for product photography: a silhouette per product type,
 * filled with the selected yarn colour and a crochet-stitch texture.
 * Swap for <Image> once you have real photos (see Product.image).
 */
export function ProductArt({
  kind,
  color,
  className = "",
  label,
}: {
  kind: ProductKind;
  color: string;
  className?: string;
  label?: string;
}) {
  const id = useId().replace(/:/g, "");
  const stitch = `url(#stitch-${id})`;
  const shape = SHAPES[kind];

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <pattern id={`stitch-${id}`} width="9" height="8" patternUnits="userSpaceOnUse">
          <path d="M1 1.5 Q4.5 8 8 1.5" fill="none" stroke="rgba(52,34,24,.22)" strokeWidth="1.3" strokeLinecap="round" />
        </pattern>
        <radialGradient id={`shade-${id}`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#000" stopOpacity=".12" />
        </radialGradient>
      </defs>
      {shape(color)}
      {shape(stitch)}
      {shape(`url(#shade-${id})`)}
      {DETAILS[kind]?.(color)}
    </svg>
  );
}

type Paint = (paint: string) => ReactNode;

const SHAPES: Record<ProductKind, Paint> = {
  scrunchie: (p) => (
    <g fill="none" stroke={p} strokeWidth="38">
      <circle cx="100" cy="100" r="54" />
    </g>
  ),
  bookmark: (p) => <path fill={p} d="M80 26h40a5 5 0 0 1 5 5v118l-25-14-25 14V31a5 5 0 0 1 5-5z" />,
  coaster: (p) => <circle fill={p} cx="100" cy="100" r="66" />,
  keychain: (p) => (
    <path fill={p} d="M100 168c-22-12-46-40-46-68 0-22 18-34 46-34s46 12 46 34c0 28-24 56-46 68z" />
  ),
  "ear-warmer": (p) => (
    <g fill="none" stroke={p} strokeWidth="30">
      <ellipse cx="100" cy="104" rx="66" ry="40" />
    </g>
  ),
  pouch: (p) => <rect fill={p} x="40" y="48" width="120" height="112" rx="10" />,
  "crop-top": (p) => (
    <path
      fill={p}
      d="M72 34h9l8 40q11 8 22 0l8-40h9l7 52q3 32 16 66H50q13-34 16-66z"
    />
  ),
  cardigan: (p) => (
    <path
      fill={p}
      d="M64 36q36 16 72 0l42 30-18 30-14-10v84H54V86L40 96 22 66z"
    />
  ),
  "bucket-hat": (p) => (
    <g fill={p}>
      <path d="M62 70q38-26 76 0l8 54H54z" />
      <path d="M24 126q76-26 152 0-10 28-76 24-66 4-76-24z" />
    </g>
  ),
  shawl: (p) => <path fill={p} d="M22 50h156l-78 104z" />,
};

const line = "rgba(52,34,24,.35)";

const DETAILS: Partial<Record<ProductKind, (color: string) => ReactNode>> = {
  bookmark: (c) => (
    <g stroke={c} strokeWidth="2.5" strokeLinecap="round">
      <path d="M100 135v20" stroke={line} />
      {[-8, -4, 0, 4, 8].map((dx) => (
        <path key={dx} d={`M100 155 L${100 + dx} 182`} />
      ))}
      <circle cx="100" cy="155" r="4" fill={c} />
    </g>
  ),
  coaster: () => (
    <g fill="none" stroke={line} strokeWidth="2" strokeDasharray="3 5">
      <circle cx="100" cy="100" r="50" />
      <circle cx="100" cy="100" r="34" />
      <circle cx="100" cy="100" r="18" />
    </g>
  ),
  keychain: () => (
    <g>
      <path d="M72 70q28-22 56 0-12 10-28 4-16 6-28-4z" fill="#6F8A4E" />
      <circle cx="100" cy="40" r="14" fill="none" stroke="#B8925A" strokeWidth="4" />
      <path d="M100 54v10" stroke="#B8925A" strokeWidth="3" />
      {[[84, 98], [112, 96], [98, 116], [80, 126], [118, 124], [100, 142]].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2" ry="3" fill="#F6E7A8" />
      ))}
    </g>
  ),
  "ear-warmer": (c) => (
    <g>
      <path d="M84 132q16-20 32 0-16 18-32 0z" fill={c} stroke={line} strokeWidth="2" />
    </g>
  ),
  pouch: () => (
    <g fill="none" stroke={line} strokeWidth="2">
      <path d="M80 48v112M120 48v112M40 85h120M40 122h120" />
      <path d="M48 56h104" strokeWidth="3" stroke="rgba(52,34,24,.5)" strokeDasharray="2 2" />
      <circle cx="150" cy="56" r="4" fill="#B8925A" stroke="none" />
    </g>
  ),
  cardigan: () => (
    <g>
      <path d="M100 52v128" stroke={line} strokeWidth="2.5" />
      {[78, 104, 130, 156].map((y) => (
        <circle key={y} cx="108" cy={y} r="3.5" fill="#8A6A4A" />
      ))}
    </g>
  ),
  "bucket-hat": () => <path d="M56 116q44-10 88 0" fill="none" stroke={line} strokeWidth="3" />,
  shawl: (c) => (
    <g stroke={c} strokeWidth="2" strokeLinecap="round">
      {Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        const x = 22 + t * 78;
        const y = 50 + t * 104;
        return <path key={`l${i}`} d={`M${x} ${y} l-8 14`} />;
      })}
      {Array.from({ length: 11 }, (_, i) => {
        const t = i / 10;
        const x = 178 - t * 78;
        const y = 50 + t * 104;
        return <path key={`r${i}`} d={`M${x} ${y} l8 14`} />;
      })}
    </g>
  ),
  "crop-top": () => (
    <path d="M60 128q40 8 80 0M58 140q42 8 84 0" fill="none" stroke={line} strokeWidth="2" strokeDasharray="4 4" />
  ),
};
