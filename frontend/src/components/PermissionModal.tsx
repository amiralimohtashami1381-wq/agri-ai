"use client";

import { ShieldAlert } from "lucide-react";

interface PermissionModalProps {
  open: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PermissionModal({
  open,
  title,
  description,
  onConfirm,
  onCancel,
}: PermissionModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
        <div className="flex items-center gap-2.5 text-emerald-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100">
            <ShieldAlert className="h-5 w-5 text-emerald-700" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600">{description}</p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 active:scale-95"
          >
            اجازه می‌دهم
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}
