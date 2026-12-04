"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, Leaf, ShieldCheck, ThumbsDown, ThumbsUp } from "lucide-react";
import { DiagnosisResponse, sendFeedback } from "@/lib/api";

export function DiagnosisCard({
  data,
  onSelectQuestion,
}: {
  data: DiagnosisResponse;
  onSelectQuestion?: (question: string) => void;
}) {
  const { result, rag_sources, mode, record_id } = data;
  const [feedbackSent, setFeedbackSent] = useState<boolean | null>(null);

  const handleFeedback = async (helpful: boolean) => {
    await sendFeedback(record_id, helpful);
    setFeedbackSent(helpful);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Leaf className="h-4 w-4 text-agri-600" />
            <span>گیاه: {result.plant_name}</span>
            <span>•</span>
            <span>
              {mode === "gemini_vision_user_key"
                ? "تحلیل آنلاین با توکن شخصی شما"
                : mode === "gemini_vision"
                ? "تحلیل چندوجهی Gemini"
                : "پایگاه دانش محلی RAG"}
            </span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900">{result.primary_diagnosis}</h2>
          {result.alternative_diagnosis && (
            <p className="mt-1 text-sm text-amber-700">
              احتمال جایگزین: {result.alternative_diagnosis}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end">
          <span className="rounded-xl bg-agri-100 px-3 py-1.5 text-sm font-bold text-agri-800">
            اطمینان: {result.confidence_percent}٪
          </span>
          {result.needs_expert_referral && (
            <span className="mt-1 flex items-center gap-1 text-xs text-rose-600">
              <AlertTriangle className="h-3.5 w-3.5" />
              نیاز به بررسی کارشناسی
            </span>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold text-slate-800">علت احتمالی</h3>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">{result.probable_cause}</p>
      </div>

      <div className="rounded-xl bg-amber-50 p-4">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-amber-900">
          <CheckCircle2 className="h-4 w-4 text-amber-600" />
          اقدام فوری (امروز)
        </h3>
        <ul className="mt-2 list-disc space-y-1 pr-5 text-sm text-amber-950">
          {result.immediate_actions.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl bg-agri-50 p-4">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-agri-900">
          <ShieldCheck className="h-4 w-4 text-agri-600" />
          برنامه نگهداری و پیشگیری
        </h3>
        <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-agri-950">
          {result.care_and_prevention}
        </p>
      </div>

      {result.follow_up_questions.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <HelpCircle className="h-4 w-4 text-slate-600" />
            سوالات تکمیلی (برای پاسخ لمس کنید)
          </h3>
          <div className="mt-2 flex flex-col gap-2">
            {result.follow_up_questions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectQuestion?.(q)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-right text-xs text-slate-700 transition hover:border-agri-500 hover:bg-agri-50 active:scale-[0.99]"
              >
                {idx + 1}. {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div>منابع بازیابی‌شده: {rag_sources.join(" | ") || "اصول عمومی"}</div>
        <div className="flex items-center gap-2">
          <span>آیا این تشخیص مفید بود؟</span>
          <button
            onClick={() => handleFeedback(true)}
            className={`rounded-lg p-1.5 ${
              feedbackSent === true ? "bg-agri-100 text-agri-700" : "hover:bg-slate-100"
            }`}
            title="مفید بود"
          >
            <ThumbsUp className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleFeedback(false)}
            className={`rounded-lg p-1.5 ${
              feedbackSent === false ? "bg-rose-100 text-rose-700" : "hover:bg-slate-100"
            }`}
            title="مفید نبود"
          >
            <ThumbsDown className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
