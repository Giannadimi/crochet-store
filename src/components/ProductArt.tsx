import { useId, type ReactNode } from "react";
import { PETALS } from "@/components/Flower";
import type { ProductKind } from "@/lib/products";

/**
 * Illustrated stand-in for product photography: a die-cut sticker per product type, filled with
 * the selected yarn colour. Shown by ProductPicture for products that have no photos.
 */
const INK = "#0a3d2c";
const LINE = { fill: "none", stroke: INK, strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function ProductArt({ kind, color, className = "", label }: { kind: ProductKind; color: string; className?: string; label?: string }) {
  const id = useId().replace(/:/g, "");
  const d = SHAPES[kind];
  const path = <path d={d} fillRule="evenodd" />;
  const extra = EXTRAS[kind]?.(color);
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <pattern id={`stitch-${id}`} width="12" height="10" patternUnits="userSpaceOnUse">
          <path d="M1.5 2 L6 7.5 L10.5 2" fill="none" stroke={INK} strokeOpacity=".2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      {/* White sticker border, ink outline, yarn colour, stitches. */}
      <g stroke="#fff" strokeWidth="19" strokeLinejoin="round" strokeLinecap="round" fill="#fff">{path}{extra}</g>
      <g stroke={INK} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" fill={INK}>{path}</g>
      {extra && <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill={color}>{extra}</g>}
      <g fill={color}>{path}</g>
      <g fill={`url(#stitch-${id})`}>{path}</g>
      {DETAILS[kind]?.()}
    </svg>
  );
}

/** Round edge made of `n` bumps, like a shell-stitch border. */
function scallop(n: number, r: number, cx = 100, cy = 100): string {
  const at = (i: number) => {
    const a = (i / n) * 2 * Math.PI;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  };
  const bump = (r * Math.sin(Math.PI / n) * 1.08).toFixed(1);
  return `M${at(0)}${Array.from({ length: n }, (_, i) => `A${bump} ${bump} 0 0 1 ${at(i + 1)}`).join("")}Z`;
}

const SHAPES: Record<ProductKind, string> = {
  scrunchie: `${scallop(11, 66)}M100 74a26 26 0 1 0 .01 0Z`,
  bookmark: "M80 22h40q6 0 6 6v116l-26-17-26 17V28q0-6 6-6Z",
  coaster: scallop(16, 70),
  keychain: "M100 176C74 166 48 132 48 100 48 78 68 68 100 70 132 68 152 78 152 100 152 132 126 166 100 176Z",
  "ear-warmer": "M100 50C150 50 180 74 180 104S150 158 100 158 20 134 20 104 50 50 100 50ZM100 82C70 82 52 91 52 103S70 124 100 124 148 115 148 103 130 82 100 82Z",
  pouch: "M42 50H158Q168 50 168 60V150Q168 162 156 162H44Q32 162 32 150V60Q32 50 42 50Z",
  "crop-top": "M62 28H76C78 58 86 72 100 72S122 58 124 28H138C140 62 146 78 162 88V150Q152 162 141.500 150 131 162 120.500 150 110 162 100 150 90 162 79.500 150 69 162 58.500 150 48 162 38 150V88C54 78 60 62 62 28Z",
  cardigan: "M72 30 56 37C42 43 36 54 32 70L14 146 40 153 54 106V168Q54 174 60 174H140Q146 174 146 168V106L160 153 186 146 168 70C164 54 158 43 144 37L128 30 100 80Z",
  "bucket-hat": "M66 54Q100 34 134 54Q146 88 150 104Q176 114 186 138Q188 146 178 149Q100 172 22 149 12 146 14 138 24 114 50 104 54 88 66 54Z",
  shawl: "M22 48H178Q188 48 181 57L107 146Q100 153 93 146L19 57Q12 48 22 48Z",
};

/** Loose parts outlined like the main shape: tassels, rings and fringe. Drawn behind it. */
const EXTRAS: Partial<Record<ProductKind, (color: string) => ReactNode>> = {
  bookmark: () => <path d="M97 128h6v18h-6ZM92 148h16l5 34H87Z" />,
  keychain: () => <path d="M100 18a17 17 0 1 0 .01 0ZM100 27a8 8 0 1 1-.01 0ZM97 52h6v20h-6Z" fillRule="evenodd" fill="#ffdd9f" />,
  shawl: () => (
    <>
      {[0, 0.17, 0.34, 0.51, 0.68, 0.85].flatMap((t) => [-1, 1].map((side) => (
        <circle key={`${side}${t}`} cx={100 + side * (80 - t * 80)} cy={64 + t * 96} r="7" />
      )))}
      <circle cx="100" cy="162" r="7" />
    </>
  ),
};

const bloom = (x: number, y: number, size: number, fill = "#fff") => (
  <path key={`${x}-${y}`} d={PETALS} fill={fill} fillRule="evenodd" transform={`translate(${x} ${y}) scale(${size / 156})`} />
);

const DETAILS: Record<ProductKind, () => ReactNode> = {
  scrunchie: () => (
    <g {...LINE} strokeOpacity=".55">
      {Array.from({ length: 11 }, (_, i) => <path key={i} d="M134 100q10-3 18 0" transform={`rotate(${(i + 0.5) * (360 / 11)} 100 100)`} />)}
    </g>
  ),
  bookmark: () => <>{bloom(100, 48, 32)}{bloom(100, 82, 32)}</>,
  coaster: () => <><circle cx="100" cy="100" r="56" {...LINE} strokeDasharray="1 10" />{bloom(100, 100, 82)}</>,
  keychain: () => (
    <>
      <path d="M100 64 118 70 142 66 134 84 146 98 122 94 100 108 78 94 54 98 66 84 58 66 82 70Z" fill="#006a47" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {[[72, 112], [128, 112], [100, 124], [82, 138], [118, 138], [100, 154]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="3" ry="4.500" fill="#ffdd9f" />)}
    </>
  ),
  "ear-warmer": () => (
    <>
      <path d="M36 84q-6 20 2 38M164 84q6 20-2 38M62 64q-3 10 4 18M138 64q3 10-4 18" {...LINE} strokeOpacity=".45" />
      {bloom(100, 140, 44)}
    </>
  ),
  pouch: () => (
    <>
      <path d="M100 72V160M34 116H166" {...LINE} strokeOpacity=".55" />
      <path d="M44 68H146" {...LINE} strokeWidth={5} strokeDasharray="1 8" />
      <circle cx="154" cy="68" r="6" fill="#ffdd9f" stroke={INK} strokeWidth="3.500" />
      {bloom(66, 95, 32)}{bloom(134, 95, 32)}{bloom(66, 139, 32)}{bloom(134, 139, 32)}
    </>
  ),
  "crop-top": () => <><path d="M40 134q60 10 120 0" {...LINE} strokeDasharray="1 9" />{bloom(100, 106, 40)}</>,
  cardigan: () => (
    <>
      <path d="M100 80V172M54 106V88M146 106V88M20 134l25 7M180 134l-25 7M56 160H144" {...LINE} />
      {bloom(76, 104, 30)}{bloom(76, 139, 30)}{bloom(127, 104, 30)}{bloom(127, 139, 30)}
      {[96, 120, 144].map((y) => <circle key={y} cx="107" cy={y} r="4" fill="#ffdd9f" stroke={INK} strokeWidth="2.500" />)}
    </>
  ),
  "bucket-hat": () => <><path d="M50 104Q100 122 150 104" {...LINE} /><path d="M28 136Q100 160 172 136" {...LINE} strokeDasharray="1 9" />{bloom(100, 78, 38)}</>,
  shawl: () => <><path d="M36 62H164" {...LINE} strokeDasharray="1 9" />{bloom(100, 92, 42)}{bloom(62, 78, 26)}{bloom(138, 78, 26)}</>,
};
