"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  Bug,
  CheckCircle2,
  Droplets,
  FlaskConical,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  UserCircle2,
} from "lucide-react";
import { PermissionModal } from "@/components/PermissionModal";
import {
  addMyPlant,
  deleteMyPlant,
  fetchCatalog,
  fetchGithubKnowledgeStatus,
  fetchMyPlants,
  getStoredUser,
  PlantSpecies,
  setStoredUser,
  UserPlant,
  UserProfile,
  waterPlant,
} from "@/lib/api";

function getDueBadge(nextDueAt: string) {
  const diffDays = Math.ceil((new Date(nextDueAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return { text: "امروز آبیاری شود", cls: "bg-rose-100 text-rose-700" };
  if (diffDays === 1) return { text: "فردا آبیاری شود", cls: "bg-amber-100 text-amber-800" };
  return { text: `${diffDays} روز دیگر`, cls: "bg-emerald-100 text-emerald-800" };
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [pots, setPots] = useState<UserPlant[]>([]);
  const [catalog, setCatalog] = useState<PlantSpecies[]>([]);

  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>("");
  const [nickname, setNickname] = useState("");
  const [potMaterial, setPotMaterial] = useState("پلاستیکی");

  const [kbStatus, setKbStatus] = useState<{ source: string; plantsCount: number; version?: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [askNotifPerm, setAskNotifPerm] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);

  const loadAll = async () => {
    const [myData, catData] = await Promise.all([fetchMyPlants(), fetchCatalog()]);
    setPots(myData);
    setCatalog(catData);
  };

  useEffect(() => {
    const stored = getStoredUser();
    setUser(stored);
    if (stored?.full_name) setNameInput(stored.full_name);
    fetchGithubKnowledgeStatus(true)
      .then((status) => {
        setKbStatus(status);
        return loadAll();
      })
      .catch(() => loadAll().catch(console.error));
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifEnabled(Notification.permission === "granted");
    }
  }, []);

  const handleAddPlant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpeciesId) return;
    const sp = catalog.find((c) => String(c.id) === selectedSpeciesId);
    await addMyPlant({
      species_id: Number(selectedSpeciesId),
      nickname: nickname.trim() || sp?.persian_name || "گیاه من",
      pot_material: potMaterial,
      light_direction: "نور غیرمستقیم",
    });
    setNickname("");
    setSelectedSpeciesId("");
    setNotice("گیاه جدید اضافه شد و یادآور آبیاری + توصیه‌های کودی و سمی آن فعال شد.");
    await loadAll();
  };

  const handleWater = async (id: number) => {
    await waterPlant(id);
    setNotice("آبیاری ثبت شد و زمان یادآور بعدی به‌روزرسانی گردید.");
    await loadAll();
  };

  const handleDelete = async (id: number) => {
    await deleteMyPlant(id);
    await loadAll();
  };

  const handleConfirmNotif = async () => {
    setAskNotifPerm(false);
    if (typeof window !== "undefined" && "Notification" in window) {
      const perm = await Notification.requestPermission();
      setNotifEnabled(perm === "granted");
      if (perm === "granted") {
        setNotice("اعلان یادآور آبیاری و رسیدگی فعال شد.");
      }
    }
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const updated = { full_name: nameInput.trim() };
    setStoredUser(updated);
    setUser(updated);
    setNotice("نام شما ذخیره شد.");
  };

  // Unique species currently owned by the user for tailored fertilizer/pest advice
  const ownedSpeciesList = catalog.filter((sp) =>
    pots.some((pot) => pot.nickname.includes(sp.persian_name) || (pot as unknown as { species_id?: number }).species_id === sp.id)
  );

  return (
    <div className="space-y-5">
      <PermissionModal
        open={askNotifPerm}
        title="مجوز ارسال اعلان (یادآور)"
        description="برای یادآوری زمان آبیاری و رسیدگی به گیاهان انتخاب‌شده، برنامه نیاز به مجوز ارسال اعلان (Notification) روی گوشی شما دارد. آیا اجازه می‌دهید؟"
        onConfirm={handleConfirmNotif}
        onCancel={() => setAskNotifPerm(false)}
      />

      <div>
        <h1 className="text-xl font-bold text-slate-900">پروفایل و تنظیمات</h1>
        <p className="text-xs text-slate-500">
          انتخاب گیاهان شما، یادآور آبیاری، توصیه‌های کودی/سمی، آپدیت و پشتیبانی
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-100 px-4 py-3 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. User Name Card (No account login) */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        <form onSubmit={handleSaveName} className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <UserCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">سلام، {user?.full_name || "دوست عزیز"}</h2>
              <p className="text-xs text-slate-500">می‌توانید نام خود را در اینجا ویرایش کنید</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="نام شما..."
              className="w-36 rounded-xl border border-slate-300 px-3 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              ذخیره نام
            </button>
          </div>
        </form>
      </section>

      {/* 2. Select User's Plants + Watering Reminders */}
      <section className="space-y-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">گیاهان من و یادآوری آبیاری</h2>
            <p className="text-[11px] text-slate-500">
              گیاهانی که در خانه دارید را انتخاب کنید تا یادآور و توصیه‌های اختصاصی فعال شوند.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAskNotifPerm(true)}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
              notifEnabled
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
          >
            <Bell className="h-4 w-4" />
            <span>{notifEnabled ? "اعلان یادآور فعال است" : "فعال‌سازی اعلان یادآور"}</span>
          </button>
        </div>

        <form onSubmit={handleAddPlant} className="grid gap-2.5 md:grid-cols-4">
          <select
            required
            value={selectedSpeciesId}
            onChange={(e) => setSelectedSpeciesId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          >
            <option value="">انتخاب گیاه...</option>
            {catalog.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.persian_name}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="نام دلخواه (اختیاری)"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />

          <select
            value={potMaterial}
            onChange={(e) => setPotMaterial(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          >
            <option value="پلاستیکی">گلدان پلاستیکی</option>
            <option value="سفالی">گلدان سفالی</option>
            <option value="سرامیکی">گلدان سرامیکی</option>
          </select>

          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            افزودن گیاه
          </button>
        </form>

        {pots.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
            هنوز گیاهی انتخاب نکرده‌اید. از منوی بالا گیاهان خود را اضافه کنید.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {pots.map((pot) => (
              <div key={pot.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{pot.nickname}</h3>
                    <p className="text-[11px] text-slate-500">جنس گلدان: {pot.pot_material}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleWater(pot.id)}
                      className="flex items-center gap-1 rounded-lg bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-sky-200"
                    >
                      <Droplets className="h-3.5 w-3.5" />
                      آبیاری شد
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(pot.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
                      className="mt-2 flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-slate-700"
                    >
                      <span>هر {r.interval_days} روز یک‌بار</span>
                      <span className={`rounded-md px-2 py-0.5 font-semibold ${badge.cls}`}>
                        {badge.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Tailored Fertilizer & Pest/Toxicity Advice for Selected Plants */}
      {ownedSpeciesList.length > 0 && (
        <section className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            توصیه‌های کودی، سمی و مراقبتی مخصوص گیاهان شما
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {ownedSpeciesList.map((sp) => (
              <div key={sp.id} className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-950">{sp.persian_name}</span>
                  {sp.toxic_to_pets && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      <AlertTriangle className="h-3 w-3" />
                      سمی برای حیوانات خانگی
                    </span>
                  )}
                </div>
                {sp.substrate && (
                  <p className="flex items-start gap-1.5 text-slate-700">
                    <FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span>
                      <strong>کوددهی:</strong> {sp.substrate.fertilizer_type} ({sp.substrate.fertilizer_schedule_growth})
                    </span>
                  </p>
                )}
                {sp.common_pests_diseases && (
                  <p className="flex items-start gap-1.5 text-slate-700">
                    <Bug className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                    <span>
                      <strong>پیشگیری آفات/بیماری:</strong> {sp.common_pests_diseases}
                    </span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. App Version & Auto-Update Status */}
      <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">نسخه و به‌روزرسانی خودکار</h2>
            <p className="text-xs text-slate-500">
              نسخه برنامه: 1.0.0 ({kbStatus?.plantsCount ?? 25} گیاه پشتیبانی‌شده)
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            به‌روزرسانی خودکار فعال است
          </span>
        </div>
      </section>

      {/* 5. Support Section */}
      <section className="rounded-2xl border border-sky-100 bg-gradient-to-l from-sky-50 to-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">پشتیبانی</h2>
              <p className="text-xs text-slate-600">
                برای ارتباط با تیم پشتیبانی و گزارش مشکل در تلگرام پیام دهید:
              </p>
            </div>
          </div>

          <a
            href="https://t.me/Agri_ai_help"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-sky-700"
          >
            <Send className="h-4 w-4" />
            <span>تلگرام پشتیبانی (@Agri_ai_help)</span>
          </a>
        </div>
      </section>
    </div>
  );
}
