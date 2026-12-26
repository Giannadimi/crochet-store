/** Small icons for studio buttons. Hidden from screen readers, so the button needs an aria-label. */
const icon = {
  viewBox: "0 0 24 24",
  className: "h-[1.125rem] w-[1.125rem] shrink-0",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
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

export const SignOutIcon = () => (
  <svg {...icon}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
    <path d="M10 8l-4 4 4 4M6 12h9" />
  </svg>
);

export const ShopIcon = () => (
  <svg {...icon}>
    <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);
