/** Small icons for studio buttons. Decorative: always next to a visible label. */
const icon = {
  viewBox: "0 0 24 24",
  className: "h-4 w-4 shrink-0",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export const EyeIcon = () => (
  <svg {...icon}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.75" />
  </svg>
);

export const PencilIcon = () => (
  <svg {...icon}>
    <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20z" />
    <path d="M14.5 6l3.5 3.5" />
  </svg>
);
