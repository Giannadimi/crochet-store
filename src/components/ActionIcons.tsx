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

export const HomeIcon = () => (
  <svg {...icon}>
    <path d="M4 11l8-7 8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
    <path d="M9.5 20.5V14h5v6.5" />
  </svg>
);

export const ParcelIcon = () => (
  <svg {...icon}>
    <path d="M12 3l8 4.3v9.4L12 21l-8-4.3V7.300z" />
    <path d="M4 7.300l8 4.400 8-4.400M12 11.700V21M8 5.150l8 4.400" />
  </svg>
);

export const TagIcon = () => (
  <svg {...icon}>
    <path d="M12.600 3.500H20a.5.5 0 0 1 .5.5v7.400L11.900 20a1.700 1.700 0 0 1-2.400 0L4 14.500a1.700 1.700 0 0 1 0-2.400z" />
    <circle cx="16" cy="8" r="1.250" />
  </svg>
);

export const PeopleIcon = () => (
  <svg {...icon}>
    <circle cx="9" cy="8" r="3.500" />
    <path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.600c2.100.8 3.500 2.700 3.500 5.400" />
  </svg>
);

export const SearchIcon = () => (
  <svg {...icon}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);

export const TrashIcon = () => (
  <svg {...icon}>
    <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.5h6.4a1.5 1.5 0 0 0 1.5-1.5l.8-12M10 11v5.5M14 11v5.5" />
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
