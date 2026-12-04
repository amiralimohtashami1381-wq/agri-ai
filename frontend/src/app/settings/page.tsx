"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Database, LogOut, RefreshCw, UserCircle2 } from "lucide-react";
import {
  AuthUser,
  fetchGithubKnowledgeStatus,
  getStoredUser,
  setStoredUser,
} from "@/lib/api";

export default function SettingsPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [kbStatus, setKbStatus] = useState<{ source: string; plantsCount: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadKb = async () => {
    try {
      const status = await fetchGithubKnowledgeStatus();
      setKbStatus(status);
      setNotice("پایگاه دانش با موفقیت همگام‌سازی شد.");
    } catch {
      setNotice("خطا در بررسی پایگاه دانش.");
    }
  };

  useEffect(() => {
    setUser(getStoredUser());
    fetchGithubKnowledgeStatus().then(setKbStatus).catch(() => {});
  }, []);

  const handleLogout = () => {
    setStoredUser(null);
    setUser(null);
    window.location.href = "/";
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">تنظیمات حساب و پایگاه دانش</h1>
        <p className="text-xs text-slate-500">
          مدیریت حساب کاربری و وضعیت منبع داده گیت‌هاب
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-agri-100 px-4 py-3 text-xs font-medium text-agri-900">
          <CheckCircle2 className="h-4 w-4 text-agri-700" />
          <span>{notice}</span>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <UserCircle2 className="h-5 w-5 text-agri-600" />
          <h2 className="font-bold text-slate-900">حساب کاربری گوگل</h2>
        </div>

        {user ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
            <div>
              <p className="text-sm font-bold text-slate-900">{user.full_name}</p>
              <p className="text-xs text-slate-600">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              خروج و بازگشت به صفحه ورود
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-500">وارد حساب کاربری نشده‌اید.</p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-agri-600" />
            <h2 className="font-bold text-slate-900">منبع داده گیت‌هاب (رایگان)</h2>
          </div>
          <button
            type="button"
            onClick={loadKb}
            className="flex items-center gap-1 rounded-xl bg-agri-50 px-3 py-1.5 text-xs font-semibold text-agri-800 hover:bg-agri-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            به‌روزرسانی
          </button>
        </div>
        <p className="text-xs leading-relaxed text-slate-600">
          اطلاعات گیاهان، عارضه‌ها و روش‌های درمان از فایل ساختاریافته{" "}
          <code className="rounded bg-slate-100 px-1">github-data/knowledge-base.json</code> و مخزن گیت‌هاب بدون نیاز به کلید API کاربر خوانده می‌شود.
        </p>
        {kbStatus && (
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
            وضعیت منبع: <span className="font-bold">{kbStatus.source}</span> | تعداد گونه‌های ثبت‌شده:{" "}
            <span className="font-bold">{kbStatus.plantsCount}</span>
          </div>
        )}
      </section>
    </div>
  );
}
