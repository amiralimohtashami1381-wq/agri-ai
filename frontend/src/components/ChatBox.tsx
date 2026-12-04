"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Send, SlidersHorizontal, X } from "lucide-react";
import { DiagnosisCard } from "@/components/DiagnosisCard";
import { DiagnosisResponse, diagnosePlant, fetchMyPlants, UserPlant } from "@/lib/api";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text?: string;
  imagePreview?: string;
  diagnosis?: DiagnosisResponse;
}

export function ChatBox({ compact = false }: { compact?: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "سلام! از برگ یا کل گلدان عکس بگیرید یا علائم گیاه را همین‌جا بنویسید تا تشخیص و راهکار را دریافت کنید.",
    },
  ]);

  const [inputText, setInputText] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [showDetails, setShowDetails] = useState(false);
  const [plantHint, setPlantHint] = useState("");
  const [wateringInfo, setWateringInfo] = useState("");
  const [lightInfo, setLightInfo] = useState("");
  const [myPots, setMyPots] = useState<UserPlant[]>([]);
  const [selectedPotId, setSelectedPotId] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    fetchMyPlants().then(setMyPots).catch(() => {});
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
    e.target.value = "";
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && !image) return;

    const userText = inputText.trim();
    const userPreview = preview;
    const currentImage = image;

    setMessages((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: "user",
        text: userText || "تصویر گیاه ارسال شد.",
        imagePreview: userPreview || undefined,
      },
    ]);
    setInputText("");
    setImage(null);
    setPreview(null);
    setLoading(true);
    setError(null);

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

    try {
      const formData = new FormData();
      formData.append("plant_hint", plantHint);
      formData.append("symptoms_text", userText);
      formData.append("watering_info", wateringInfo);
      formData.append("light_info", lightInfo);
      if (selectedPotId) {
        formData.append("user_plant_id", selectedPotId);
      }
      if (currentImage) {
        formData.append("image", currentImage);
      }

      const data = await diagnosePlant(formData);
      if (!plantHint && data.result.plant_name) {
        setPlantHint(data.result.plant_name);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          diagnosis: data,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  };

  return (
    <div className={`flex flex-col ${compact ? "h-full" : "h-[calc(100dvh-9rem)] md:h-[calc(100dvh-7rem)]"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">چت تشخیص هوشمند</span>
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          جزئیات محیطی
        </button>
      </div>

      {showDetails && (
        <div className="mb-2 grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <select
            value={selectedPotId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedPotId(id);
              const pot = myPots.find((p) => String(p.id) === id);
              if (pot) {
                setPlantHint(pot.nickname);
                setLightInfo(pot.light_direction);
              }
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">ثبت در پرونده گلدان (اختیاری)</option>
            {myPots.map((pot) => (
              <option key={pot.id} value={pot.id}>
                {pot.nickname}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="نام گیاه (مثلاً پتوس)"
              value={plantHint}
              onChange={(e) => setPlantHint(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="وضعیت آبیاری"
              value={wateringInfo}
              onChange={(e) => setWateringInfo(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          <input
            type="text"
            placeholder="نور و جهت پنجره"
            value={lightInfo}
            onChange={(e) => setLightInfo(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      <div className="flex-1 space-y-3 overflow-y-auto px-1 pb-3">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"}`}>
            {msg.role === "user" ? (
              <div className="max-w-[85%] space-y-2 rounded-2xl rounded-tr-sm bg-agri-600 px-3.5 py-2.5 text-xs text-white shadow-sm md:text-sm">
                {msg.imagePreview && (
                  <img
                    src={msg.imagePreview}
                    alt="تصویر ارسالی"
                    className="max-h-44 w-full rounded-xl object-cover"
                  />
                )}
                {msg.text && <p className="leading-relaxed">{msg.text}</p>}
              </div>
            ) : msg.diagnosis ? (
              <div className="w-full">
                <DiagnosisCard
                  data={msg.diagnosis}
                  onSelectQuestion={(q) => {
                    setInputText(`پاسخ به «${q}»: `);
                    inputRef.current?.focus();
                  }}
                />
              </div>
            ) : (
              <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 shadow-sm md:text-sm">
                {msg.text}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex justify-end">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin text-agri-600" />
              <span>در حال بررسی...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs text-rose-700">{error}</div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="mt-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {preview && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-slate-50 p-1.5">
            <img src={preview} alt="پیش‌نمایش" className="h-12 w-12 rounded-lg object-cover" />
            <span className="flex-1 truncate text-xs text-slate-600">تصویر آماده ارسال</span>
            <button
              type="button"
              onClick={() => {
                setImage(null);
                setPreview(null);
              }}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-1.5">
          <label
            title="گرفتن عکس با دوربین"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-agri-50 text-agri-700 hover:bg-agri-100 active:scale-95"
          >
            <Camera className="h-5 w-5" />
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageSelect}
              className="hidden"
            />
          </label>

          <label
            title="انتخاب از گالری"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 active:scale-95"
          >
            <ImagePlus className="h-5 w-5" />
            <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
          </label>

          <textarea
            ref={inputRef}
            rows={1}
            placeholder="توضیحات یا علائم گیاه را بنویسید..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            className="max-h-24 min-h-[40px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-agri-500 focus:bg-white focus:outline-none md:text-sm"
          />

          <button
            type="submit"
            disabled={loading || (!inputText.trim() && !image)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-agri-600 text-white hover:bg-agri-700 active:scale-95 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
