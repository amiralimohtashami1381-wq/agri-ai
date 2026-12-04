"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, Sparkles } from "lucide-react";
import {
  AuthUser,
  fetchCatalog,
  fetchGithubKnowledgeStatus,
  fetchMyPlants,
  getStoredUser,
  googleLogin,
  UserPlant,
} from "@/lib/api";

export default function HomePage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mounted, setMounted] = useState(false);

  // Login form state
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Dashboard stats
  const [pots, setPots] = useState<UserPlant[]>([]);
  const [catalogCount, setCatalogCount] = useState(25);
  const [kbSource, setKbSource] = useState("github_data");

  useEffect(() => {
    setMounted(true);
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("agri-auth-changed", sync);
    return () => window.removeEventListener("agri-auth-changed", sync);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchMyPlants().then(setPots).catch(() => {});
    fetchCatalog().then((list) => setCatalogCount(list.length)).catch(() => {});
    fetchGithubKnowledgeStatus()
      .then((kb) => setKbSource(kb.source))
      .catch(() => {});
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const logged = await googleLogin({
        email: email.trim(),
        full_name: fullName.trim() || "کاربر AGRI AI",
      });
      setUser(logged);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "خطا در ورود");
    } finally {
      setLoginLoading(false);
    }
  };

  if (!mounted) return null;

  // 1. Login Screen (First Screen before sign-in)
  if (!user) {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center bg-cover bg-center p-4"
        style={{ backgroundImage: "url('/assets/backgrounds/bg-mobile-hero.jpg')" }}
      >
        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]" />
        <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/20 bg-white/95 p-6 shadow-2xl backdrop-blur">
          <div className="flex flex-col items-center text-center">
            <img
              src="/assets/app-icon.jpg"
              alt="AGRI AI"
              className="h-20 w-20 rounded-2xl object-cover shadow-md"
            />
            <h1 className="mt-3 text-2xl font-bold text-slate-900">AGRI AI</h1>
            <p className="mt-1 text-xs text-slate-600">
              دستیار هوشمند تشخیص عارضه و نگهداری گیاهان آپارتمانی
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                ورود با ایمیل گوگل
              </label>
              <div className="relative">
                <Mail className="absolute right-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  dir="ltr"
                  placeholder="name@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-9 pl-3 text-left text-sm focus:border-agri-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                نام نمایشی (اختیاری)
              </label>
              <input
                type="text"
                placeholder="مثلاً: امیر"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-agri-500 focus:outline-none"
              />
            </div>

            {loginError && <p className="text-xs text-rose-600">{loginError}</p>}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-xl bg-agri-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-agri-700 active:scale-[0.99] disabled:opacity-60"
            >
              {loginLoading ? "در حال ورود..." : "ورود به داشبورد"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const dueTodayCount = pots.filter((p) =>
    p.reminders.some((r) => new Date(r.next_due_at).getTime() <= Date.now())
  ).length;

  // 2. Dashboard (After sign-in)
  return (
    <div
      className="space-y-5 rounded-3xl bg-cover bg-center p-3 md:p-5"
      style={{ backgroundImage: "url('/assets/backgrounds/bg-mobile-light.jpg')" }}
    >
      {/* Welcome Banner */}
      <section
        className="relative overflow-hidden rounded-3xl bg-cover bg-center p-6 text-white shadow-md"
        style={{ backgroundImage: "url('/assets/backgrounds/bg-mobile-hero.jpg')" }}
      >
        <div className="absolute inset-0 bg-agri-900/70" />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              <span>داشبورد هوشمند گیاهان</span>
            </div>
            <h1 className="mt-2 text-xl font-bold md:text-2xl">سلام، {user.full_name}</h1>
            <p className="mt-1 text-xs text-agri-100">
              برای باز کردن چت‌باکس و منوی سریع، از دکمه گوشه پایین صفحه استفاده کنید.
            </p>
          </div>
          <img
            src="/assets/app-icon.jpg"
            alt="AGRI AI"
            className="hidden h-16 w-16 rounded-2xl object-cover shadow-lg sm:block"
          />
        </div>
      </section>

      {/* Summary Stats */}
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-white/60 bg-white/90 p-3.5 text-center shadow-sm backdrop-blur">
          <p className="text-xl font-bold text-agri-700">{pots.length}</p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-600">گلدان‌های ثبت‌شده</p>
        </div>
        <div className="rounded-2xl border border-white/60 bg-white/90 p-3.5 text-center shadow-sm backdrop-blur">
          <p className="text-xl font-bold text-sky-600">{dueTodayCount}</p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-600">نیازمند آبیاری امروز</p>
        </div>
        <div className="rounded-2xl border border-white/60 bg-white/90 p-3.5 text-center shadow-sm backdrop-blur">
          <p className="text-xl font-bold text-amber-600">{catalogCount}</p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-600">
            گیاه در پایگاه دانش ({kbSource === "github_remote" ? "گیت‌هاب" : "آماده"})
          </p>
        </div>
      </section>

      {/* Quick-Access Graphic Cards using User's Assets */}
      <section className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/chat"
          className="group flex items-center gap-4 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-sm transition hover:border-agri-400 hover:shadow-md"
        >
          <img
            src="/assets/icons-graphic/ai-assistant.jpg"
            alt="چت تشخیص"
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-bold text-slate-900 group-hover:text-agri-700">چت تشخیص هوشمند</h2>
            <p className="mt-1 text-xs text-slate-500">
              گرفتن عکس از برگ و گفتگو برای عارضه‌یابی فوری
            </p>
          </div>
        </Link>

        <Link
          href="/plants"
          className="group flex items-center gap-4 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-sm transition hover:border-agri-400 hover:shadow-md"
        >
          <img
            src="/assets/icons-graphic/smart-irrigation.jpg"
            alt="گلدان‌های من"
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-bold text-slate-900 group-hover:text-agri-700">گلدان‌های من</h2>
            <p className="mt-1 text-xs text-slate-500">
              مدیریت آبیاری، تاریخچه تشخیص و وضعیت هر گلدان
            </p>
          </div>
        </Link>

        <Link
          href="/catalog"
          className="group flex items-center gap-4 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-sm transition hover:border-agri-400 hover:shadow-md"
        >
          <img
            src="/assets/icons-graphic/crop-health.jpg"
            alt="دانشنامه"
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-bold text-slate-900 group-hover:text-agri-700">دانشنامه گیاهان</h2>
            <p className="mt-1 text-xs text-slate-500">
              ترکیب خاک، pH، نور، دما، کوددهی و نکات نگهداری
            </p>
          </div>
        </Link>

        <Link
          href="/settings"
          className="group flex items-center gap-4 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-sm transition hover:border-agri-400 hover:shadow-md"
        >
          <img
            src="/assets/icons-graphic/soil-sensor.jpg"
            alt="تنظیمات"
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <h2 className="font-bold text-slate-900 group-hover:text-agri-700">تنظیمات و گیت‌هاب</h2>
            <p className="mt-1 text-xs text-slate-500">
              مدیریت حساب کاربری و همگام‌سازی پایگاه دانش گیت‌هاب
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}
