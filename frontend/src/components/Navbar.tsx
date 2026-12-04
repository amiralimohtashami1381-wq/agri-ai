"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getStoredUser, UserProfile } from "@/lib/api";
import {
  AgriLogoIcon,
  ChatBotIcon,
  EncyclopediaIcon,
  ProfileLeafIcon,
} from "@/components/AppIcons";

const TABS = [
  { href: "/", label: "چت", icon: ChatBotIcon },
  { href: "/catalog", label: "دانشنامه", icon: EncyclopediaIcon },
  { href: "/profile", label: "پروفایل", icon: ProfileLeafIcon },
];

export function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);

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
      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-emerald-800">
            <AgriLogoIcon className="h-9 w-9 shadow-sm" />
            <span className="text-lg tracking-tight">AGRI AI</span>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
                    active ? "bg-emerald-700 text-white shadow-sm" : "text-slate-600 hover:bg-emerald-50"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Android Mobile Bottom 3-Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex justify-around border-t border-emerald-100 bg-white/95 py-2 backdrop-blur md:hidden">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-w-[72px] flex-col items-center gap-1 rounded-xl px-3 py-1 text-xs font-medium transition ${
                active ? "text-emerald-700 font-bold" : "text-slate-500"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
