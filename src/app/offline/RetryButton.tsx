"use client";

import { useEffect } from "react";

export function RetryButton() {
  // Automatically go back when the connection returns.
  useEffect(() => {
    const onOnline = () => window.location.reload();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return (
    <button onClick={() => window.location.reload()} className="btn-primary mt-8">
      Try again
    </button>
  );
}
