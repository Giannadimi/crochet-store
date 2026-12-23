"use client";

import { useCart } from "@/components/CartProvider";

export function OpenCartButton() {
  const { open } = useCart();
  return (
    <button onClick={open} className="btn-primary">
      Return to basket
    </button>
  );
}
