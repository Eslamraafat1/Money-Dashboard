import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PULSE® — Your money. Your momentum.",
    short_name: "PULSE",
    description: "A demo personal-finance workspace with fictional data.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0B1020",
    theme_color: "#0B1020",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
