# AGRI AI — دستیار هوشمند گیاهان آپارتمانی در ایران

این مخزن شامل پیاده‌سازی کامل نسخه اول (MVP) سامانه **AGRI AI** است:
- **بک‌اند (`backend/`):** FastAPI + SQLAlchemy + سیستم بازیابی دانش محلی (RAG) + اتصال به مدل چندوجهی Gemini با خروجی JSON ساختاریافته + کاتالوگ ۲۵ گیاه آپارتمانی محبوب ایران.
- **فرانت‌اند (`frontend/`):** Next.js (App Router + Tailwind CSS) با چیدمان راست‌به‌چپ (RTL) فارسی، صفحه تشخیص تصویری، بخش «گلدان‌های من» و دانشنامه گیاهان.

---

## ۱. راه‌اندازی بک‌اند (Python 3.11+)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
# در صورت داشتن کلید Gemini، مقدار GEMINI_API_KEY را در .env وارد کنید (بدون آن هم حالت rag_fallback فعال است)
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

مستندات تعاملی API پس از اجرا در آدرس زیر در دسترس است:
`http://localhost:8000/docs`

### اجرای تست‌های خودکار بک‌اند
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

---

## ۲. راه‌اندازی فرانت‌اند (نیازمند Node.js 20+)

```powershell
cd frontend
npm install
npm run dev
```

سپس مرورگر را روی `http://localhost:3000` باز کنید.

---

## ۳. اجرا و تست روی گوشی اندروید

1. **تست سریع روی شبکه وای‌فای (PWA):**
   - بک‌اند را با `--host 0.0.0.0` اجرا کنید:
     ```powershell
     cd backend
     .\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000
     ```
   - فرانت‌اند را در مرورگر کروم گوشی اندروید با IP سیستم (مثلاً `http://192.168.1.10:3000`) باز کنید. آدرس API به‌صورت خودکار به همان IP روی پورت `8000` متصل می‌شود و دکمه دوربین مستقیم گوشی در چت‌باکس فعال است.
   - از منوی کروم گزینه **Add to Home screen / Install app** را بزنید تا به‌صورت اپلیکیشن مستقل اندروید نصب شود.

2. **خروجی APK نیتیو با Capacitor (اختیاری):**
   - پس از تنظیم `output: 'export'` در `next.config.mjs` و اجرای `npm run build`، با `npx cap init` و `npx cap add android` می‌توانید پروژه اندروید استودیو و فایل `.apk` بسازید.

---

## ۳. پایگاه داده PostgreSQL + pgvector و Redis (اختیاری برای محیط عملیاتی)

```powershell
docker compose up -d
```
سپس `DATABASE_URL` را در `backend/.env` روی PostgreSQL تنظیم کنید.
