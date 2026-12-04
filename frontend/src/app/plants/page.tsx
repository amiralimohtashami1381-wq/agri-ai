"use client";

import { useEffect, useState } from "react";
import { Droplets, History, Plus, Trash2 } from "lucide-react";
import {
  addMyPlant,
  deleteMyPlant,
  DiagnosisHistoryItem,
  fetchCatalog,
  fetchMyPlants,
  fetchPotDiagnoses,
  PlantSpecies,
  UserPlant,
  waterPlant,
} from "@/lib/api";

function getDueBadge(nextDueAt: string) {
  const diffDays = Math.ceil((new Date(nextDueAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) {
    return { text: "امروز نیاز به آبیاری دارد", cls: "bg-rose-100 text-rose-700" };
  }
  if (diffDays === 1) {
    return { text: "فردا آبیاری شود", cls: "bg-amber-100 text-amber-800" };
  }
  return { text: `${diffDays} روز دیگر`, cls: "bg-agri-100 text-agri-800" };
}

export default function MyPlantsPage() {
  const [pots, setPots] = useState<UserPlant[]>([]);
  const [catalog, setCatalog] = useState<PlantSpecies[]>([]);
  const [nickname, setNickname] = useState("");
  const [speciesId, setSpeciesId] = useState<string>("");
  const [potMaterial, setPotMaterial] = useState("پلاستیکی");
  const [lightDirection, setLightDirection] = useState("جنوبی با نور فیلترشده");
  const [histories, setHistories] = useState<Record<number, DiagnosisHistoryItem[]>>({});
  const [openHistoryId, setOpenHistoryId] = useState<number | null>(null);

  const load = async () => {
    const [myData, catData] = await Promise.all([fetchMyPlants(), fetchCatalog()]);
    setPots(myData);
    setCatalog(catData);
  };

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return;
    await addMyPlant({
      species_id: speciesId ? Number(speciesId) : null,
      nickname: nickname.trim(),
      pot_material: potMaterial,
      light_direction: lightDirection,
    });
    setNickname("");
    await load();
  };

  const handleWater = async (id: number) => {
    await waterPlant(id);
    await load();
  };

  const handleDelete = async (id: number) => {
    await deleteMyPlant(id);
    await load();
  };

  const toggleHistory = async (id: number) => {
    if (openHistoryId === id) {
      setOpenHistoryId(null);
      return;
    }
    const data = await fetchPotDiagnoses(id);
    setHistories((prev) => ({ ...prev, [id]: data }));
    setOpenHistoryId(id);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">گلدان‌های من و یادآور هوشمند آبیاری</h1>
        <p className="text-xs text-slate-500">
          فاصله آبیاری بر اساس فصل و جنس گلدان (سفالی/پلاستیکی) تنظیم می‌شود.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5"
      >
        <input
          type="text"
          placeholder="نام دلخواه (مثلاً پتوس پذیرایی)"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-agri-500 focus:outline-none"
        />
        <select
          value={speciesId}
          onChange={(e) => setSpeciesId(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-agri-500 focus:outline-none"
        >
          <option value="">انتخاب گونه گیاه...</option>
          {catalog.map((p) => (
            <option key={p.id} value={p.id}>
              {p.persian_name}
            </option>
          ))}
        </select>
        <select
          value={potMaterial}
          onChange={(e) => setPotMaterial(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-agri-500 focus:outline-none"
        >
          <option value="پلاستیکی">گلدان پلاستیکی</option>
          <option value="سفالی">گلدان سفالی</option>
          <option value="سرامیکی">گلدان سرامیکی</option>
        </select>
        <input
          type="text"
          placeholder="جهت نور (مثلاً شرقی)"
          value={lightDirection}
          onChange={(e) => setLightDirection(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-agri-500 focus:outline-none"
        />
        <button
          type="submit"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-agri-600 px-4 py-2 text-sm font-bold text-white hover:bg-agri-700 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          افزودن گلدان
        </button>
      </form>

      {pots.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          هنوز گلدانی ثبت نکرده‌اید. اولین گلدان خود را از فرم بالا اضافه کنید.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {pots.map((pot) => (
          <div key={pot.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900">{pot.nickname}</h2>
                <p className="text-xs text-slate-500">
                  جنس: {pot.pot_material} | نور: {pot.light_direction}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleWater(pot.id)}
                  className="flex items-center gap-1 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 active:scale-95"
                >
                  <Droplets className="h-4 w-4" />
                  آبیاری شد
                </button>
                <button
                  onClick={() => handleDelete(pot.id)}
                  title="حذف گلدان"
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {pot.reminders.map((r) => {
              const badge = getDueBadge(r.next_due_at);
              return (
                <div
                  key={r.id}
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700"
                >
                  <span>
                    {r.title} — هر {r.interval_days} روز یک‌بار
                  </span>
                  <span className={`rounded-lg px-2 py-0.5 font-semibold ${badge.cls}`}>
                    {badge.text}
                  </span>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => toggleHistory(pot.id)}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5" />
              {openHistoryId === pot.id ? "بستن تاریخچه تشخیص" : "مشاهده تاریخچه تشخیص‌ها"}
            </button>

            {openHistoryId === pot.id && (
              <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
                {(histories[pot.id] || []).length === 0 ? (
                  <p className="text-center text-xs text-slate-400">
                    هنوز تشخیصی برای این گلدان ثبت نشده است.
                  </p>
                ) : (
                  (histories[pot.id] || []).map((h) => (
                    <div key={h.id} className="rounded-xl bg-slate-50 p-2.5 text-xs">
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>{h.primary_diagnosis}</span>
                        <span className="text-agri-700">{h.confidence_percent}٪</span>
                      </div>
                      {h.user_notes && <p className="mt-1 text-slate-600">{h.user_notes}</p>}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
