"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Droplets,
  FlaskConical,
  Search,
  Sprout,
  Sun,
  Thermometer,
} from "lucide-react";
import { fetchCatalog, PlantSpecies } from "@/lib/api";

const CATEGORIES = [
  "همه",
  "مقاوم و کم‌نیاز",
  "نیم‌سایه و رطوبت‌دوست",
  "نورپسند و گل‌دهنده",
];

export default function CatalogPage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("همه");
  const [plants, setPlants] = useState<PlantSpecies[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    fetchCatalog(query).then(setPlants).catch(console.error);
  }, [query]);

  const filtered =
    selectedCategory === "همه"
      ? plants
      : plants.filter((p) => p.category === selectedCategory);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">دانشنامه تخصصی گیاهان آپارتمانی</h1>
          <p className="text-xs text-slate-500">
            شامل ترکیب خاک، pH، کوددهی، دما، رطوبت و نکات کلیدی نگهداری
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="جستجو (نام فارسی، علمی یا بازاری)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm focus:border-agri-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Pills (scrollable on Android) */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCategory === cat
                ? "bg-agri-600 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((p) => {
          const isOpen = expandedId === p.id;
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{p.persian_name}</h2>
                  <p className="text-xs italic text-slate-500">{p.scientific_name}</p>
                  {p.market_aliases && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      اسامی بازاری: {p.market_aliases}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-lg bg-agri-100 px-2.5 py-1 text-[11px] font-medium text-agri-800">
                  {p.category}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-700">
                <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-2.5 py-2">
                  <Droplets className="h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    تابستان {p.watering_interval_summer_days} روز / زمستان{" "}
                    {p.watering_interval_winter_days} روز
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-2.5 py-2">
                  <Thermometer className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>{p.temperature_range}</span>
                </div>
              </div>

              <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                <Sun className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>{p.light_requirement}</span>
              </div>

              {p.toxic_to_pets && (
                <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  سمی برای حیوانات خانگی و کودکان
                </div>
              )}

              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : p.id)}
                className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {isOpen ? (
                  <>
                    بستن جزئیات تخصصی
                    <ChevronUp className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    مشاهده خاک، کود، رطوبت و نکات نگهداری
                    <ChevronDown className="h-4 w-4" />
                  </>
                )}
              </button>

              {isOpen && (
                <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3 text-xs text-slate-700">
                  <div className="rounded-xl bg-sky-50/70 p-2.5">
                    <span className="font-bold text-sky-900">نیاز رطوبتی: </span>
                    {p.humidity_requirement}
                  </div>

                  {p.substrate && (
                    <div className="space-y-1.5 rounded-xl bg-agri-50/70 p-3">
                      <div className="flex items-center gap-1.5 font-bold text-agri-900">
                        <Sprout className="h-4 w-4 text-agri-600" />
                        بستر و ترکیب خاک استاندارد
                      </div>
                      <p>{p.substrate.soil_mix}</p>
                      <p className="text-[11px] text-agri-800">محدوده pH مناسب: {p.substrate.ph_range}</p>

                      <div className="mt-2 flex items-center gap-1.5 font-bold text-agri-900">
                        <FlaskConical className="h-4 w-4 text-agri-600" />
                        برنامه تغذیه و کوددهی
                      </div>
                      <p>
                        <span className="font-semibold">کود پیشنهادی: </span>
                        {p.substrate.fertilizer_type}
                      </p>
                      <p>
                        <span className="font-semibold">فصل رشد (بهار و تابستان): </span>
                        {p.substrate.fertilizer_schedule_growth}
                      </p>
                      <p>
                        <span className="font-semibold">فصل رکود (پاییز و زمستان): </span>
                        {p.substrate.fertilizer_schedule_dormant}
                      </p>
                    </div>
                  )}

                  {p.propagation_method && (
                    <div className="rounded-xl bg-emerald-50/70 p-2.5">
                      <span className="font-bold text-emerald-900">روش تکثیر: </span>
                      {p.propagation_method}
                    </div>
                  )}

                  {p.repotting_guide && (
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <span className="font-bold text-slate-900">تعویض گلدان: </span>
                      {p.repotting_guide}
                    </div>
                  )}

                  {p.pruning_guide && (
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <span className="font-bold text-slate-900">هرس: </span>
                      {p.pruning_guide}
                    </div>
                  )}

                  {p.common_pests_diseases && (
                    <div className="rounded-xl bg-rose-50/70 p-2.5 text-rose-950">
                      <span className="font-bold">آفات و بیماری‌های رایج: </span>
                      {p.common_pests_diseases}
                    </div>
                  )}

                  {p.notes && (
                    <div className="rounded-xl bg-amber-50 p-2.5 text-amber-950">
                      <span className="font-bold">نکته کلیدی: </span>
                      {p.notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
