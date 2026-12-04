import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AGRI AI - دستیار هوشمند گیاهان آپارتمانی",
    short_name: "AGRI AI",
    description: "تشخیص هوشمند بیماری، تکثیر و نگهداری گیاهان آپارتمانی",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#15803d",
    lang: "fa",
    dir: "rtl",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
