import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Jasmine Crochet — Handmade crochet clothing & accessories",
    short_name: "Jasmine Crochet",
    description: "Hand-crocheted clothing and accessories, made in small batches.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffbf5",
    theme_color: "#fffbf5",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Accessories", url: "/?category=accessories#shop", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Wearables", url: "/?category=wearables#shop", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Made to order", url: "/?category=made-to-order#shop", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
