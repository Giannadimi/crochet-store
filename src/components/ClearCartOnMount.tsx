"use client";

import { useEffect } from "react";
import { useCart } from "@/components/CartProvider";

/** Empties the cart once the success page has confirmed the session is paid/complete. */
export function ClearCartOnMount() {
  const { clear, hydrated } = useCart();
  useEffect(() => {
    if (hydrated) clear();
  }, [hydrated, clear]);
  return null;
}
