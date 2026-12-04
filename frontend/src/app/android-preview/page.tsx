"use client";

import { useState } from "react";
import { Battery, RotateCcw, Smartphone, Wifi } from "lucide-react";

export default function AndroidPreviewPage() {
  const [route, setRoute] = useState("/");
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <div className="flex flex-col items-center justify-center space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
          <Smartphone className="h-4 w-4" />
          <span>شبیه‌ساز اندروید (۳۹۰×۸۴۴)</span>
        </div>
        <div className="flex gap-1.5">
          {[
            { path: "/", label: "چت / ورود" },
            { path: "/catalog", label: "دانشنامه" },
            { path: "/profile", label: "پروفایل" },
          ].map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => setRoute(item.path)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                route === item.path
                  ? "bg-emerald-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
            title="بارگذاری مجدد"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Android Phone Frame */}
      <div className="relative w-[390px] overflow-hidden rounded-[44px] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
        {/* Android Status Bar with Punch-Hole Camera */}
        <div
          dir="ltr"
          className="relative flex h-8 items-center justify-between bg-slate-900 px-6 text-[11px] font-medium text-white"
        >
          <span>14:55</span>
          <div className="absolute left-1/2 top-2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-black ring-2 ring-slate-800" />
          <div className="flex items-center gap-1.5">
            <span>5G</span>
            <Wifi className="h-3.5 w-3.5" />
            <Battery className="h-4 w-4" />
          </div>
        </div>

        {/* Live App Screen inside Android Viewport */}
        <div className="h-[740px] w-full overflow-hidden bg-slate-50">
          <iframe
            key={`${route}-${reloadKey}`}
            src={route}
            title="AGRI AI Android Preview"
            className="h-full w-full border-0"
          />
        </div>

        {/* Android Gesture Pill */}
        <div className="flex h-6 items-center justify-center bg-white">
          <div className="h-1 w-28 rounded-full bg-slate-400" />
        </div>
      </div>
    </div>
  );
}
