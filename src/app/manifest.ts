import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Date Ideas",
    short_name: "Dates",
    description: "Our shared list of date ideas.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f9f3ea",
    theme_color: "#f9f3ea",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Add an idea", url: "/ideas/new", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Surprise us", url: "/surprise", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
