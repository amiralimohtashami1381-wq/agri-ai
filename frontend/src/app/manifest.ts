import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AGRI AI - دستیار هوشمند گیاهان آپارتمانی",
    short_name: "AGRI AI",
    description: "تشخیص هوشمند عارضه، آفات و برنامه نگهداری گیاهان آپارتمانی",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#15803d",
    lang: "fa",
    dir: "rtl",
    orientation: "portrait",
    icons: [
      {
        src: "/assets/app-icon.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}
