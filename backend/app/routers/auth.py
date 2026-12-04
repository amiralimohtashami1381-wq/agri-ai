from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Form, HTTPException
from fastapi.responses import HTMLResponse
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.user import User

router = APIRouter(prefix="/api/auth", tags=["auth"])


class GoogleLoginPayload(BaseModel):
    id_token: str


class ProfileUpdatePayload(BaseModel):
    user_id: int
    full_name: str | None = None


@router.post("/google")
def google_login(payload: GoogleLoginPayload, db: Session = Depends(get_db)):
    """Verify a real Google OAuth ID token and sign in or register the user."""
    settings = get_settings()
    if not settings.google_client_id:
        raise HTTPException(
            status_code=503,
            detail="شناسه GOOGLE_CLIENT_ID در تنظیمات سرور ثبت نشده است.",
        )

    try:
        idinfo = id_token.verify_oauth2_token(
            payload.id_token,
            google_requests.Request(),
            settings.google_client_id,
        )
    except Exception as exc:
        raise HTTPException(status_code=401, detail=f"توکن گوگل نامعتبر است: {exc}") from exc

    if not idinfo.get("email_verified"):
        raise HTTPException(status_code=401, detail="ایمیل حساب گوگل تایید نشده است.")

    email = (idinfo.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="ایمیل در حساب گوگل یافت نشد.")

    full_name = idinfo.get("name") or email.split("@")[0]
    google_sub = idinfo.get("sub")
    avatar_url = idinfo.get("picture")

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            google_sub=google_sub,
            avatar_url=avatar_url,
            full_name=full_name,
        )
        db.add(user)
    else:
        user.google_sub = google_sub or user.google_sub
        user.avatar_url = avatar_url or user.avatar_url
        user.full_name = full_name or user.full_name

    db.commit()
    db.refresh(user)

    return {
        "user_id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "avatar_url": user.avatar_url,
    }


@router.post("/google/callback", response_class=HTMLResponse)
def google_login_callback(credential: str = Form(default=""), id_token_param: str = Form(default="", alias="id_token"), db: Session = Depends(get_db)):
    """Handle Google OAuth form_post redirect and deep-link back into the Android app."""
    token = credential or id_token_param
    if not token:
        raise HTTPException(status_code=400, detail="توکن گوگل دریافت نشد.")

    user_data = google_login(GoogleLoginPayload(id_token=token), db=db)
    qs = urlencode(
        {
            "user_id": user_data["user_id"],
            "email": user_data["email"],
            "full_name": user_data["full_name"],
            "avatar_url": user_data.get("avatar_url") or "",
        }
    )
    deep_link = f"com.agriai.app://auth?{qs}"
    return f"""<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head><meta charset="utf-8"><title>بازگشت به AGRI AI</title></head>
<body style="font-family:sans-serif;text-align:center;padding:40px;background:#f0fdf4;color:#14532d">
  <h3>ورود با موفقیت انجام شد</h3>
  <p>در حال بازگشت به برنامه AGRI AI...</p>
  <script>window.location.href = {deep_link!r};</script>
  <a href="{deep_link}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#15803d;color:#fff;border-radius:12px;text-decoration:none;">بازگشت به برنامه</a>
</body>
</html>"""


@router.patch("/profile")
def update_profile(payload: ProfileUpdatePayload, db: Session = Depends(get_db)):
    """Update user's display name."""
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="کاربر یافت نشد.")
    if payload.full_name:
        user.full_name = payload.full_name
    db.commit()
    db.refresh(user)
    return {
        "user_id": user.id,
        "email": user.email,
        "full_name": user.full_name,
    }
