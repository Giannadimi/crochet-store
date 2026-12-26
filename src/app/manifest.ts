import type { MetadataRoute } from "next";
import en from "@/messages/en.json";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: en.meta.title,
    short_name: "Jasmine Crochet",
    description: en.meta.description,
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
      { name: en.nav.accessories, url: "/?category=accessories#shop", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: en.nav.wearables, url: "/?category=wearables#shop", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: en.nav.madeToOrder, url: "/?category=made-to-order#shop", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
