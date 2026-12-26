"use client";

import { useCart } from "@/components/CartProvider";
import { useI18n } from "@/components/I18nProvider";

export function OpenCartButton() {
  const { open } = useCart();
  const { m } = useI18n();
  return (
    <button onClick={open} className="btn-primary">
      {m.cancel.return}
    </button>
  );
}
