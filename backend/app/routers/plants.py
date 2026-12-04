import json
from datetime import datetime
from pathlib import Path

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.plant import PlantSpecies
from app.models.user import DiagnosisRecord, Reminder, User, UserPlant
from app.schemas.plants import DiagnosisHistoryOut, PlantSpeciesOut, UserPlantCreate, UserPlantOut
from app.services.reminders import calculate_watering_interval, next_due_date

router = APIRouter(prefix="/api/plants", tags=["plants"])


def _get_default_user(db: Session, user_id: int = 1) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        user = User(phone="09120000000", full_name="کاربر نمونه AGRI AI", city="تهران")
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


@router.get("/catalog", response_model=list[PlantSpeciesOut])
def list_catalog(
    q: str = Query(default="", description="جستجو در نام فارسی، علمی یا اسامی بازاری"),
    category: str = Query(default="", description="فیلتر دسته‌بندی"),
    db: Session = Depends(get_db),
):
    """List or search the 25+ Iranian houseplant species catalog."""
    query = db.query(PlantSpecies)
    if category:
        query = query.filter(PlantSpecies.category == category)
    plants = query.order_by(PlantSpecies.id.asc()).all()
    if q:
        q_lower = q.strip().lower()
        plants = [
            p
            for p in plants
            if q_lower in p.persian_name.lower()
            or q_lower in p.scientific_name.lower()
            or q_lower in p.market_aliases.lower()
        ]
    return plants


@router.get("/my", response_model=list[UserPlantOut])
def list_my_plants(user_id: int = 1, db: Session = Depends(get_db)):
    """List all pots registered under My Plants for the user."""
    return (
        db.query(UserPlant)
        .filter(UserPlant.user_id == user_id)
        .order_by(UserPlant.created_at.desc())
        .all()
    )


@router.post("/my", response_model=UserPlantOut)
def add_my_plant(payload: UserPlantCreate, user_id: int = 1, db: Session = Depends(get_db)):
    """Add a pot to My Plants and auto-create a seasonal watering reminder."""
    user = _get_default_user(db, user_id)
    species = (
        db.query(PlantSpecies).filter(PlantSpecies.id == payload.species_id).first()
        if payload.species_id
        else None
    )
    pot = UserPlant(
        user_id=user.id,
        species_id=species.id if species else None,
        nickname=payload.nickname,
        pot_material=payload.pot_material,
        light_direction=payload.light_direction,
        last_watered_at=datetime.utcnow(),
    )
    db.add(pot)
    db.flush()

    summer_days = species.watering_interval_summer_days if species else 7
    winter_days = species.watering_interval_winter_days if species else 14
    interval = calculate_watering_interval(
        summer_days=summer_days,
        winter_days=winter_days,
        pot_material=payload.pot_material,
        city=user.city,
    )
    db.add(
        Reminder(
            user_plant_id=pot.id,
            task_type="آبیاری",
            title=f"آبیاری {payload.nickname}",
            interval_days=interval,
            next_due_at=next_due_date(interval),
            is_active=True,
        )
    )
    db.commit()
    db.refresh(pot)
    return pot


@router.get("/my/{plant_id}/diagnoses", response_model=list[DiagnosisHistoryOut])
def list_pot_diagnoses(plant_id: int, db: Session = Depends(get_db)):
    """List saved diagnosis history for a specific pot."""
    pot = db.query(UserPlant).filter(UserPlant.id == plant_id).first()
    if not pot:
        raise HTTPException(status_code=404, detail="گلدان مورد نظر یافت نشد.")
    return (
        db.query(DiagnosisRecord)
        .filter(DiagnosisRecord.user_plant_id == plant_id)
        .order_by(DiagnosisRecord.created_at.desc())
        .all()
    )


@router.delete("/my/{plant_id}")
def delete_my_plant(plant_id: int, db: Session = Depends(get_db)):
    """Delete a pot and its reminders/diagnoses."""
    pot = db.query(UserPlant).filter(UserPlant.id == plant_id).first()
    if not pot:
        raise HTTPException(status_code=404, detail="گلدان مورد نظر یافت نشد.")
    db.delete(pot)
    db.commit()
    return {"status": "deleted", "id": plant_id}


@router.get("/github-kb")
def get_github_knowledge_base():
    """Fetch the plant & disorder knowledge base from GitHub Raw URL (if configured) or local github-data."""
    settings = get_settings()
    if settings.github_kb_url:
        try:
            resp = httpx.get(settings.github_kb_url, timeout=10.0)
            resp.raise_for_status()
            return {"source": "github_remote", "data": resp.json()}
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"خطا در دریافت داده از گیت‌هاب: {exc}") from exc

    local_kb = Path(__file__).resolve().parents[3] / "github-data" / "knowledge-base.json"
    if local_kb.exists():
        return {"source": "github_data_local", "data": json.loads(local_kb.read_text(encoding="utf-8"))}
    raise HTTPException(status_code=404, detail="فایل پایگاه دانش گیت‌هاب یافت نشد.")


@router.post("/my/{plant_id}/water", response_model=UserPlantOut)
def mark_watered(plant_id: int, db: Session = Depends(get_db)):
    """Mark a pot as watered today and reschedule its watering reminder."""
    pot = db.query(UserPlant).filter(UserPlant.id == plant_id).first()
    if not pot:
        raise HTTPException(status_code=404, detail="گلدان مورد نظر یافت نشد.")

    now = datetime.utcnow()
    pot.last_watered_at = now
    for rem in pot.reminders:
        if rem.task_type == "آبیاری" and rem.is_active:
            rem.next_due_at = next_due_date(rem.interval_days, now)
    db.commit()
    db.refresh(pot)
    return pot


@router.get("/my/{plant_id}/diagnoses", response_model=list[DiagnosisHistoryOut])
def list_pot_diagnoses(plant_id: int, db: Session = Depends(get_db)):
    """List saved diagnosis history for a specific pot."""
    pot = db.query(UserPlant).filter(UserPlant.id == plant_id).first()
    if not pot:
        raise HTTPException(status_code=404, detail="گلدان مورد نظر یافت نشد.")
    return (
        db.query(DiagnosisRecord)
        .filter(DiagnosisRecord.user_plant_id == plant_id)
        .order_by(DiagnosisRecord.created_at.desc())
        .all()
    )


@router.delete("/my/{plant_id}")
def delete_my_plant(plant_id: int, db: Session = Depends(get_db)):
    """Delete a pot and its reminders/diagnoses."""
    pot = db.query(UserPlant).filter(UserPlant.id == plant_id).first()
    if not pot:
        raise HTTPException(status_code=404, detail="گلدان مورد نظر یافت نشد.")
    db.delete(pot)
    db.commit()
    return {"status": "deleted", "id": plant_id}


@router.get("/github-kb")
def get_github_knowledge_base():
    """Fetch the plant & disorder knowledge base from GitHub Raw URL (if configured) or local github-data."""
    settings = get_settings()
    if settings.github_kb_url:
        try:
            resp = httpx.get(settings.github_kb_url, timeout=10.0)
            resp.raise_for_status()
            return {"source": "github_remote", "data": resp.json()}
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"خطا در دریافت داده از گیت‌هاب: {exc}") from exc

    local_kb = Path(__file__).resolve().parents[3] / "github-data" / "knowledge-base.json"
    if local_kb.exists():
        return {"source": "github_data_local", "data": json.loads(local_kb.read_text(encoding="utf-8"))}
    raise HTTPException(status_code=404, detail="فایل پایگاه دانش گیت‌هاب یافت نشد.")
