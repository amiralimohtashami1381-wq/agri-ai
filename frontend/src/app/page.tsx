"use client";

import { useEffect, useState } from "react";
import { Sparkles, User } from "lucide-react";
import { AgriLogoIcon } from "@/components/AppIcons";
import { ChatBox } from "@/components/ChatBox";
import { getStoredUser, setStoredUser, UserProfile } from "@/lib/api";

export default function HomePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [mounted, setMounted] = useState(false);
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    setMounted(true);
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("agri-auth-changed", sync);
    return () => window.removeEventListener("agri-auth-changed", sync);
  }, []);

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) return;
    const profile: UserProfile = { full_name: cleanName };
    setStoredUser(profile);
    setUser(profile);
  };

  if (!mounted) return null;

  // 1. Welcome Message + Ask User's Name (No account login)
  if (!user) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/95 p-6 shadow-2xl backdrop-blur">
          <div className="flex flex-col items-center text-center">
            <AgriLogoIcon className="h-20 w-20 shadow-md" />
            <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              <span>خوش آمدید</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">به AGRI AI خوش آمدید</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              دستیار هوشمند و همراه همیشگی شما برای مراقبت، تکثیر، تغذیه و تشخیص بیماری گیاهان آپارتمانی.
            </p>
          </div>

          <form onSubmit={handleContinue} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                نام شما چیست؟
              </label>
              <div className="relative">
                <User className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="نام خود را بنویسید..."
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-9 pl-3 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-800 active:scale-[0.99]"
            >
              شروع استفاده از برنامه
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Chat Section (Main screen after entering name)
  return <ChatBox />;
}
