import type { MetadataRoute } from "next";

/** What a phone or computer needs to know to keep the admin on its home screen, like any other app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ShopPilot",
    short_name: "ShopPilot",
    description: "Your orders, products and customers.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#0D031B",
    theme_color: "#0D031B",
    categories: ["business", "shopping"],
    icons: [
      { src: "/app/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/app/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ],
    // Shown after a long press on the picture.
    shortcuts: [
      { name: "Orders", url: "/orders" },
      { name: "New order", url: "/orders/new" },
      { name: "Add a product", url: "/products/new" }
    ]
  };
}
