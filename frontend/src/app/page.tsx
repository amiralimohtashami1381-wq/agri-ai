"use client";

import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { AlertCircle, ShieldCheck, Sparkles } from "lucide-react";
import { AgriLogoIcon } from "@/components/AppIcons";
import { ChatBox } from "@/components/ChatBox";
import { AuthUser, getApiBase, getStoredUser, googleLogin, setStoredUser } from "@/lib/api";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              width?: number;
              text?: string;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "616222933684-r27m8gvm38t5hv1ajbpg04ere7cctqvj.apps.googleusercontent.com";

export default function HomePage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isNativeAndroid, setIsNativeAndroid] = useState(false);

  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
    setIsNativeAndroid(Capacitor.isNativePlatform());
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener("agri-auth-changed", sync);
    return () => window.removeEventListener("agri-auth-changed", sync);
  }, []);

  // Listen for Deep Link callback (com.agriai.app://auth?...) inside Android app
  useEffect(() => {
    if (!mounted || !Capacitor.isNativePlatform()) return;

    const listenerPromise = CapApp.addListener("appUrlOpen", async ({ url }) => {
      if (!url.startsWith("com.agriai.app://auth")) return;
      try {
        const parsed = new URL(url);
        const userId = Number(parsed.searchParams.get("user_id") || "0");
        const email = parsed.searchParams.get("email") || "";
        const fullName = parsed.searchParams.get("full_name") || "کاربر گوگل";
        const avatarUrl = parsed.searchParams.get("avatar_url") || null;

        if (userId && email) {
          const loggedUser: AuthUser = {
            user_id: userId,
            email,
            full_name: fullName,
            avatar_url: avatarUrl,
          };
          setStoredUser(loggedUser);
          setUser(loggedUser);
        }
      } catch {
        setLoginError("خطا در دریافت اطلاعات ورود از گوگل");
      } finally {
        setLoginLoading(false);
        await Browser.close().catch(() => {});
      }
    });

    return () => {
      listenerPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, [mounted]);

  // Desktop Web Google Identity Services button
  useEffect(() => {
    if (!mounted || user || !GOOGLE_CLIENT_ID || isNativeAndroid) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response.credential) {
            setLoginError("توکن ورود از گوگل دریافت نشد.");
            return;
          }
          setLoginLoading(true);
          setLoginError(null);
          try {
            const logged = await googleLogin(response.credential);
            setUser(logged);
          } catch (err) {
            setLoginError(err instanceof Error ? err.message : "خطا در تایید حساب گوگل");
          } finally {
            setLoginLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "filled_blue",
        size: "large",
        width: 300,
        text: "signin_with",
        locale: "fa",
      });
      return true;
    };

    if (!initGoogle()) {
      const timer = setInterval(() => {
        if (initGoogle()) clearInterval(timer);
      }, 300);
      return () => clearInterval(timer);
    }
  }, [mounted, user, isNativeAndroid]);

  const handleAndroidInAppGoogleLogin = async () => {
    setLoginLoading(true);
    setLoginError(null);
    const redirectUri = `${getApiBase()}/api/auth/google/callback`;
    const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: "id_token",
      response_mode: "form_post",
      scope: "openid email profile",
      nonce,
      prompt: "select_account",
    });
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    try {
      await Browser.open({ url: authUrl, presentationStyle: "popover" });
    } catch {
      setLoginError("خطا در باز کردن پنجره ورود گوگل");
      setLoginLoading(false);
    }
  };

  if (!mounted) return null;

  // 1. Welcome Message + Google Email Login Screen
  if (!user) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/15 bg-white/95 p-6 shadow-2xl backdrop-blur">
          <div className="flex flex-col items-center text-center">
            <AgriLogoIcon className="h-20 w-20 shadow-md" />
            <div className="mt-4 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              <span>خوش آمدید</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">به AGRI AI خوش آمدید</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              دستیار هوشمند و همراه همیشگی شما برای مراقبت، تکثیر، تغذیه و تشخیص بیماری گیاهان آپارتمانی.
            </p>
          </div>

          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>برای شروع، وارد حساب ایمیل گوگل خود شوید</span>
            </div>

            {isNativeAndroid ? (
              <button
                type="button"
                onClick={handleAndroidInAppGoogleLogin}
                disabled={loginLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-60"
              >
                <span>{loginLoading ? "در حال اتصال به گوگل..." : "ورود با حساب گوگل"}</span>
              </button>
            ) : GOOGLE_CLIENT_ID ? (
              <div className="flex flex-col items-center gap-3">
                <div ref={googleBtnRef} className="flex justify-center" />
                {loginLoading && (
                  <p className="text-xs text-slate-600">در حال تایید حساب گوگل...</p>
                )}
              </div>
            ) : (
              <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex items-center gap-1.5 font-bold text-amber-900">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Google Client ID تنظیم نشده است</span>
                </div>
                <p>مقدار Client ID را در تنظیمات قرار دهید.</p>
              </div>
            )}

            {loginError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs text-rose-600">
                {loginError}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 2. Chat Section (Main screen after login)
  return <ChatBox />;
}
