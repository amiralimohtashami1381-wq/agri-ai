from fastapi import APIRouter, Depends, HTTPException
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.user import User

router = APIRouter(prefix="/api/auth", tags=["auth"])


class OtpRequest(BaseModel):
    phone: str


class OtpVerify(BaseModel):
    phone: str
    code: str
    city: str = "تهران"


class GoogleLoginPayload(BaseModel):
    id_token: str | None = None
    email: str | None = None
    full_name: str = "کاربر گوگل"


class ProfileUpdatePayload(BaseModel):
    user_id: int
    full_name: str | None = None


@router.post("/google")
def google_login(payload: GoogleLoginPayload, db: Session = Depends(get_db)):
    """Sign in or register using a Google account (ID token in prod, or email in dev)."""
    settings = get_settings()
    email = payload.email
    full_name = payload.full_name
    google_sub: str | None = None
    avatar_url: str | None = None

    if payload.id_token and settings.google_client_id:
        try:
            idinfo = id_token.verify_oauth2_token(
                payload.id_token,
                google_requests.Request(),
                settings.google_client_id,
            )
            email = idinfo.get("email")
            full_name = idinfo.get("name") or full_name
            google_sub = idinfo.get("sub")
            avatar_url = idinfo.get("picture")
        except Exception as exc:
            raise HTTPException(status_code=401, detail=f"توکن گوگل نامعتبر است: {exc}") from exc

    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="ایمیل گوگل معتبر الزامی است.")

    email = email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            google_sub=google_sub,
            avatar_url=avatar_url,
            full_name=full_name,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return {
        "user_id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "avatar_url": user.avatar_url,
    }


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


@router.post("/request-otp")
def request_otp(payload: OtpRequest):
    """Mock OTP sender for development; always accepts code 1234."""
    return {
        "status": "sent",
        "phone": payload.phone,
        "dev_hint": "کد تایید آزمایشی: 1234",
    }


@router.post("/verify-otp")
def verify_otp(payload: OtpVerify, db: Session = Depends(get_db)):
    """Verify OTP and return or create the user profile."""
    if payload.code != "1234":
        raise HTTPException(status_code=400, detail="کد تایید نامعتبر است.")

    user = db.query(User).filter(User.phone == payload.phone).first()
    if not user:
        user = User(phone=payload.phone, city=payload.city)
        db.add(user)
        db.commit()
        db.refresh(user)

    return {
        "user_id": user.id,
        "phone": user.phone,
        "full_name": user.full_name,
        "city": user.city,
    }
