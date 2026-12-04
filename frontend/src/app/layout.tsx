import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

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
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-slate-50 pb-20 font-sans md:pb-6">
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
        <Navbar />
        <main className="mx-auto max-w-5xl px-3 py-4 md:px-4 md:py-6">{children}</main>
      </body>
    </html>
  );
}
