"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Send, X } from "lucide-react";
import { DiagnosisCard } from "@/components/DiagnosisCard";
import { PermissionModal } from "@/components/PermissionModal";
import { DiagnosisResponse, diagnosePlant } from "@/lib/api";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text?: string;
  imagePreview?: string;
  diagnosis?: DiagnosisResponse;
}

export function ChatBox() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "چه طور می تونم کمک تون کنم ؟ می‌توانید درباره تکثیر، خاک، کود، آبیاری یا بیماری گیاهان سوال بپرسید و برای تشخیص دقیق‌تر بیماری، عکس برگ یا گلدان را بفرستید.",
    },
  ]);

  const [inputText, setInputText] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [pendingPermission, setPendingPermission] = useState<"camera" | "gallery" | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
    e.target.value = "";
  };

  const requestMediaAccess = (type: "camera" | "gallery") => {
    const key = `agri_perm_${type}`;
    if (typeof window !== "undefined" && localStorage.getItem(key) === "granted") {
      if (type === "camera") cameraInputRef.current?.click();
      else galleryInputRef.current?.click();
      return;
    }
    setPendingPermission(type);
  };

  const confirmPermission = () => {
    if (!pendingPermission) return;
    localStorage.setItem(`agri_perm_${pendingPermission}`, "granted");
    const target = pendingPermission;
    setPendingPermission(null);
    if (target === "camera") cameraInputRef.current?.click();
    else galleryInputRef.current?.click();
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
        text: userText || "تصویر گیاه برای بررسی ارسال شد.",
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
      formData.append("symptoms_text", userText);
      if (currentImage) {
        formData.append("image", currentImage);
      }

      const data = await diagnosePlant(formData);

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
    <div className="flex h-[calc(100dvh-10rem)] flex-col md:h-[calc(100dvh-7.5rem)]">
      <PermissionModal
        open={pendingPermission !== null}
        title={pendingPermission === "camera" ? "مجوز دسترسی به دوربین" : "مجوز دسترسی به گالری تصاویر"}
        description={
          pendingPermission === "camera"
            ? "برای گرفتن عکس از برگ یا گیاه جهت تشخیص بیماری، برنامه به دوربین گوشی شما نیاز دارد. آیا اجازه می‌دهید؟"
            : "برای انتخاب عکس گیاه از حافظه گوشی جهت بررسی، آیا اجازه دسترسی به گالری تصاویر را می‌دهید؟"
        }
        onConfirm={confirmPermission}
        onCancel={() => setPendingPermission(null)}
      />

      {/* Chatbox Title Banner */}
      <div className="mb-3 rounded-2xl bg-gradient-to-l from-emerald-800 to-emerald-600 px-4 py-3 text-white shadow-sm">
        <h1 className="text-base font-bold md:text-lg">چه طور می تونم کمک تون کنم ؟</h1>
        <p className="text-[11px] text-emerald-100">
          پاسخ به سوالات گیاهان و اسکن عکس برای تشخیص بیماری
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-1 pb-3">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-start" : "justify-end"}`}>
            {msg.role === "user" ? (
              <div className="max-w-[85%] space-y-2 rounded-2xl rounded-tr-sm bg-emerald-700 px-4 py-3 text-xs text-white shadow-sm md:text-sm">
                {msg.imagePreview && (
                  <img
                    src={msg.imagePreview}
                    alt="تصویر ارسالی"
                    className="max-h-48 w-full rounded-xl object-cover"
                  />
                )}
                {msg.text && <p className="leading-relaxed">{msg.text}</p>}
              </div>
            ) : msg.diagnosis ? (
              msg.diagnosis.result.is_conversational ? (
                <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-emerald-100 bg-white px-4 py-3 text-xs leading-relaxed text-slate-800 shadow-sm md:text-sm">
                  {msg.diagnosis.result.conversational_reply}
                </div>
              ) : (
                <div className="w-full max-w-2xl">
                  <DiagnosisCard
                    data={msg.diagnosis}
                    onSelectQuestion={(q) => {
                      if (q.includes("عکس")) {
                        requestMediaAccess("camera");
                      } else {
                        setInputText(`پاسخ به «${q}»: `);
                        inputRef.current?.focus();
                      }
                    }}
                  />
                </div>
              )
            ) : (
              <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-emerald-100 bg-white px-4 py-3 text-xs leading-relaxed text-slate-800 shadow-sm md:text-sm">
                {msg.text}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex justify-end">
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-100 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
              <span>در حال بررسی...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs text-rose-700">{error}</div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSend} className="mt-2 rounded-2xl border border-emerald-100 bg-white p-2 shadow-sm">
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

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleImageSelect}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelect}
          className="hidden"
        />

        <div className="flex items-end gap-1.5">
          <button
            type="button"
            onClick={() => requestMediaAccess("camera")}
            title="گرفتن عکس با دوربین"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 active:scale-95"
          >
            <Camera className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => requestMediaAccess("gallery")}
            title="انتخاب از گالری"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 active:scale-95"
          >
            <ImagePlus className="h-5 w-5" />
          </button>

          <textarea
            ref={inputRef}
            rows={1}
            placeholder="سوال یا علائم گیاه را بنویسید..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            className="max-h-28 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs focus:border-emerald-600 focus:bg-white focus:outline-none md:text-sm"
          />

          <button
            type="submit"
            disabled={loading || (!inputText.trim() && !image)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 active:scale-95 disabled:opacity-40"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
}
