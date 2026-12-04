from datetime import datetime
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    """User account with city/climate profile for seasonal adjustments."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True, index=True, nullable=True)
    email: Mapped[str | None] = mapped_column(String(180), unique=True, index=True, nullable=True)
    google_sub: Mapped[str | None] = mapped_column(String(120), unique=True, nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    full_name: Mapped[str] = mapped_column(String(100), default="کاربر مهمان")
    city: Mapped[str] = mapped_column(String(80), default="تهران")
    climate_zone: Mapped[str] = mapped_column(String(60), default="نیمه‌خشک")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    plants: Mapped[list["UserPlant"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )


class UserPlant(Base):
    """A user's specific pot in My Plants (گلدان‌های من)."""

    __tablename__ = "user_plants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    species_id: Mapped[int | None] = mapped_column(ForeignKey("plant_species.id"), nullable=True)
    nickname: Mapped[str] = mapped_column(String(120))
    pot_material: Mapped[str] = mapped_column(String(40), default="پلاستیکی")  # سفالی / پلاستیکی / سرامیکی
    light_direction: Mapped[str] = mapped_column(String(60), default="جنوبی با نور فیلترشده")
    image_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    last_watered_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    owner: Mapped["User"] = relationship(back_populates="plants")
    diagnoses: Mapped[list["DiagnosisRecord"]] = relationship(
        back_populates="user_plant", cascade="all, delete-orphan"
    )
    reminders: Mapped[list["Reminder"]] = relationship(
        back_populates="user_plant", cascade="all, delete-orphan"
    )


class DiagnosisRecord(Base):
    """Saved diagnosis history for a pot or standalone chat session."""

    __tablename__ = "diagnosis_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_plant_id: Mapped[int | None] = mapped_column(ForeignKey("user_plants.id"), nullable=True)
    image_path: Mapped[str | None] = mapped_column(String(300), nullable=True)
    user_notes: Mapped[str] = mapped_column(Text, default="")
    plant_name: Mapped[str] = mapped_column(String(120))
    primary_diagnosis: Mapped[str] = mapped_column(String(200))
    confidence_percent: Mapped[int] = mapped_column(Integer)
    alternative_diagnosis: Mapped[str | None] = mapped_column(String(200), nullable=True)
    structured_response_json: Mapped[str] = mapped_column(Text)
    user_feedback_helpful: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    user_plant: Mapped["UserPlant | None"] = relationship(back_populates="diagnoses")


class Reminder(Base):
    """Watering, fertilizing, or treatment reminder for a pot."""

    __tablename__ = "reminders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_plant_id: Mapped[int] = mapped_column(ForeignKey("user_plants.id"), index=True)
    task_type: Mapped[str] = mapped_column(String(50))  # آبیاری، کوددهی، سم‌پاشی، تعویض گلدان
    title: Mapped[str] = mapped_column(String(150))
    interval_days: Mapped[int] = mapped_column(Integer, default=7)
    next_due_at: Mapped[datetime] = mapped_column(DateTime)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    user_plant: Mapped["UserPlant"] = relationship(back_populates="reminders")
