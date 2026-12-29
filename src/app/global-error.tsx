"use client";

import { useEffect } from "react";

/** Last resort, when even the page frame can't load. It gets no styles or texts from the app, so it brings its own. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#ffa2dc", color: "#0a3d2c", fontFamily: "system-ui, sans-serif" }}>
        <title>Jasmine Crochet</title>
        <main role="alert" style={{ padding: 24, maxWidth: 420, textAlign: "center", lineHeight: 1.5 }}>
          <h1 style={{ margin: 0, fontSize: 28 }}>Jasmine Crochet</h1>
          <p>This page couldn&apos;t load. Please try again in a moment.</p>
          <p lang="el">Η σελίδα δεν φόρτωσε. Δοκίμασε ξανά σε λίγο.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ border: 0, borderRadius: 999, padding: "14px 24px", background: "#0a3d2c", color: "#fff", font: "inherit", fontWeight: 600, cursor: "pointer" }}
          >
            Try again · <span lang="el">Δοκίμασε ξανά</span>
          </button>
        </main>
      </body>
    </html>
  );
}
