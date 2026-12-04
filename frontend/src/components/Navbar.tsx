"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, Flower2, LayoutDashboard, MessageSquare, Settings, X } from "lucide-react";
import { AuthUser, getStoredUser } from "@/lib/api";
import { ChatBox } from "@/components/ChatBox";

const LINKS = [
  { href: "/", label: "داشبورد", icon: LayoutDashboard },
  { href: "/chat", label: "چت تشخیص", icon: MessageSquare },
  { href: "/plants", label: "گلدان‌های من", icon: Flower2 },
  { href: "/catalog", label: "دانشنامه", icon: BookOpen },
  { href: "/settings", label: "تنظیمات", icon: Settings },
];

export function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("agri-auth-changed", sync);
    return () => window.removeEventListener("agri-auth-changed", sync);
  }, []);

  if (!user && pathname === "/") {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-agri-800">
            <img
              src="/assets/app-icon.jpg"
              alt="AGRI AI"
              className="h-9 w-9 rounded-xl object-cover shadow-sm"
            />
            <span className="text-base md:text-lg">AGRI AI</span>
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex">
            {LINKS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    active ? "bg-agri-600 text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Corner Quick Access Icon to open Sidebar + Chatbox */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            title="منوی سریع و چت‌باکس کناری"
            className="flex items-center gap-1.5 rounded-xl bg-agri-50 px-3 py-2 text-xs font-bold text-agri-800 shadow-sm hover:bg-agri-100 active:scale-95"
          >
            <img src="/assets/icons/ai-assistant.svg" alt="" className="h-4 w-4" />
            <span>دسترسی سریع</span>
          </button>
        </div>
      </header>

      {/* Floating Corner Quick-Access Button for Android Thumb Reach */}
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="باز کردن نوار کناری و چت‌باکس"
        className="fixed bottom-5 left-5 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-agri-600 text-white shadow-lg transition hover:bg-agri-700 active:scale-95"
      >
        <img src="/assets/icons/ai-assistant.svg" alt="چت سریع" className="h-7 w-7 brightness-0 invert" />
      </button>

      {/* Slide-over Sidebar Drawer with Quick Navigation + Embedded ChatBox */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-2">
                <img src="/assets/app-icon.jpg" alt="AGRI AI" className="h-8 w-8 rounded-lg object-cover" />
                <div>
                  <p className="text-sm font-bold text-slate-900">منوی سریع و چت‌باکس</p>
                  <p className="text-[11px] text-slate-500">{user?.email || "کاربر مهمان"}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Nav Links inside Sidebar */}
            <div className="grid grid-cols-5 gap-1 border-b border-slate-100 bg-slate-50 p-2">
              {LINKS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium ${
                      active ? "bg-agri-600 text-white" : "text-slate-600 hover:bg-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Embedded ChatBox inside Sidebar */}
            <div className="flex-1 overflow-hidden p-3">
              <ChatBox compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
