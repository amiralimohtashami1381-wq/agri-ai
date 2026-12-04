import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const vazirmatn = Vazirmatn({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AGRI AI | دستیار هوشمند گیاهان آپارتمانی",
  description: "تشخیص هوشمند عارضه، آفات و برنامه نگهداری گیاهان آپارتمانی",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AGRI AI",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#15803d",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body className={`${vazirmatn.className} min-h-screen bg-slate-50 pb-20 md:pb-6`}>
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
        <Navbar />
        <main className="mx-auto max-w-5xl px-3 py-4 md:px-4 md:py-6">{children}</main>
      </body>
    </html>
  );
}
