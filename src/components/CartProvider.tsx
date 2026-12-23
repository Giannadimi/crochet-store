"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  MAX_CART_LINES,
  getColor,
  getProductById,
  getSize,
  lineKey,
  maxQuantity,
  unitPriceCents,
  type ColorSwatch,
  type Product,
  type SizeOption,
} from "@/lib/products";

const STORAGE_KEY = "jasmine-crochet:cart:v1";

/** What we persist: identifiers and quantity only. Prices are always derived from the catalog. */
export interface CartLine {
  productId: string;
  colorId: string;
  sizeId: string;
  quantity: number;
}

export interface ResolvedCartLine extends CartLine {
  key: string;
  product: Product;
  color: ColorSwatch;
  size: SizeOption;
  unitPriceCents: number;
  lineTotalCents: number;
}

type Action =
  | { type: "hydrate"; lines: CartLine[] }
  | { type: "add"; line: CartLine }
  | { type: "setQty"; key: string; quantity: number }
  | { type: "remove"; key: string }
  | { type: "clear" };

const keyOf = (l: CartLine) => lineKey(l.productId, l.colorId, l.sizeId);

/** Quantity of a product already in the cart, optionally excluding one line. */
function productQty(lines: CartLine[], productId: string, exceptKey?: string) {
  return lines.reduce(
    (n, l) => (l.productId === productId && keyOf(l) !== exceptKey ? n + l.quantity : n),
    0,
  );
}

/** Drop unknown products/variants and clamp quantities to current stock limits. */
function sanitize(lines: CartLine[]): CartLine[] {
  const out: CartLine[] = [];
  for (const l of lines) {
    const product = getProductById(l.productId);
    if (!product || !getColor(product, l.colorId) || !getSize(product, l.sizeId)) continue;
    if (!Number.isInteger(l.quantity) || l.quantity < 1) continue;
    const room = maxQuantity(product) - productQty(out, product.id);
    if (room <= 0) continue;
    out.push({ ...l, quantity: Math.min(l.quantity, room) });
  }
  return out.slice(0, MAX_CART_LINES);
}

function reducer(state: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case "hydrate":
      return sanitize(action.lines);
    case "add": {
      const product = getProductById(action.line.productId);
      if (!product) return state;
      const key = keyOf(action.line);
      const existing = state.find((l) => keyOf(l) === key);
      const room = maxQuantity(product) - productQty(state, product.id, key);
      const quantity = Math.min((existing?.quantity ?? 0) + action.line.quantity, room);
      if (quantity <= 0) return state;
      if (existing) return state.map((l) => (keyOf(l) === key ? { ...l, quantity } : l));
      if (state.length >= MAX_CART_LINES) return state;
      return [...state, { ...action.line, quantity }];
    }
    case "setQty": {
      const line = state.find((l) => keyOf(l) === action.key);
      if (!line) return state;
      if (action.quantity <= 0) return state.filter((l) => keyOf(l) !== action.key);
      const product = getProductById(line.productId)!;
      const room = maxQuantity(product) - productQty(state, product.id, action.key);
      const quantity = Math.max(1, Math.min(action.quantity, room));
      return state.map((l) => (keyOf(l) === action.key ? { ...l, quantity } : l));
    }
    case "remove":
      return state.filter((l) => keyOf(l) !== action.key);
    case "clear":
      return [];
  }
}

interface CartContextValue {
  lines: ResolvedCartLine[];
  itemCount: number;
  subtotalCents: number;
  hydrated: boolean;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  addItem: (line: CartLine) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  /** How many more units of this product can still be added. */
  remainingFor: (productId: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, []);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const skipNextWrite = useRef(false);

  // Load once on the client (localStorage doesn't exist during SSR).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "hydrate", lines: JSON.parse(raw) as CartLine[] });
    } catch {
      /* corrupted or blocked storage: start empty */
    }
    setHydrated(true);

    // Keep multiple tabs / the installed app window in sync.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      try {
        skipNextWrite.current = true;
        dispatch({ type: "hydrate", lines: e.newValue ? (JSON.parse(e.newValue) as CartLine[]) : [] });
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota / private mode */
    }
  }, [state, hydrated]);

  const lines = useMemo<ResolvedCartLine[]>(
    () =>
      state.map((l) => {
        const product = getProductById(l.productId)!;
        const color = getColor(product, l.colorId)!;
        const size = getSize(product, l.sizeId)!;
        const unit = unitPriceCents(product, size);
        return { ...l, key: keyOf(l), product, color, size, unitPriceCents: unit, lineTotalCents: unit * l.quantity };
      }),
    [state],
  );

  const addItem = useCallback((line: CartLine) => dispatch({ type: "add", line }), []);
  const setQuantity = useCallback((key: string, quantity: number) => dispatch({ type: "setQty", key, quantity }), []);
  const removeItem = useCallback((key: string) => dispatch({ type: "remove", key }), []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  const remainingFor = useCallback(
    (productId: string) => {
      const product = getProductById(productId);
      return product ? Math.max(0, maxQuantity(product) - productQty(state, productId)) : 0;
    },
    [state],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      itemCount: lines.reduce((n, l) => n + l.quantity, 0),
      subtotalCents: lines.reduce((n, l) => n + l.lineTotalCents, 0),
      hydrated,
      isOpen,
      open,
      close,
      addItem,
      setQuantity,
      removeItem,
      clear,
      remainingFor,
    }),
    [lines, hydrated, isOpen, open, close, addItem, setQuantity, removeItem, clear, remainingFor],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
