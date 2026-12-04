import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.user import DiagnosisRecord
from app.schemas.diagnosis import DiagnosisRequestContext, DiagnosisResponse
from app.services.ai_core import run_diagnosis
from app.services.rag import retrieve_knowledge
from app.services.vision_local import analyze_plant_image

router = APIRouter(prefix="/api/diagnose", tags=["diagnose"])


class FeedbackPayload(BaseModel):
    helpful: bool


@router.post("", response_model=DiagnosisResponse)
async def diagnose_plant(
    plant_hint: str = Form(default=""),
    symptoms_text: str = Form(default=""),
    watering_info: str = Form(default=""),
    light_info: str = Form(default=""),
    recent_changes: str = Form(default=""),
    user_plant_id: int | None = Form(default=None),
    image: UploadFile | None = File(default=None),
    x_user_gemini_key: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    """Analyze a plant photo and context using RAG + AGRI AI core."""
    settings = get_settings()
    saved_image_path: Path | None = None

    if image and image.filename:
        ext = Path(image.filename).suffix.lower() or ".jpg"
        if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
            raise HTTPException(status_code=400, detail="فرمت تصویر باید jpg، png یا webp باشد.")
        filename = f"{uuid.uuid4().hex}{ext}"
        saved_image_path = settings.upload_dir / filename
        content = await image.read()
        saved_image_path.write_bytes(content)

    ctx = DiagnosisRequestContext(
        plant_hint=plant_hint,
        symptoms_text=symptoms_text,
        watering_info=watering_info,
        light_info=light_info,
        recent_changes=recent_changes,
        user_plant_id=user_plant_id,
    )

    visual_metrics = None
    combined_symptoms = symptoms_text
    if saved_image_path and saved_image_path.exists():
        try:
            visual_metrics = analyze_plant_image(saved_image_path)
            if visual_metrics.inferred_symptom_keywords:
                combined_symptoms = f"{symptoms_text} {' '.join(visual_metrics.inferred_symptom_keywords)}".strip()
        except Exception:
            visual_metrics = None

    rag = retrieve_knowledge(db=db, plant_hint=plant_hint, symptoms_text=combined_symptoms)
    try:
        result, mode = run_diagnosis(
            ctx=ctx,
            rag=rag,
            image_path=saved_image_path,
            user_api_key=x_user_gemini_key,
            visual_metrics=visual_metrics,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    record = DiagnosisRecord(
        user_plant_id=user_plant_id,
        image_path=str(saved_image_path) if saved_image_path else None,
        user_notes=symptoms_text,
        plant_name=result.plant_name,
        primary_diagnosis=result.primary_diagnosis,
        confidence_percent=result.confidence_percent,
        alternative_diagnosis=result.alternative_diagnosis,
        structured_response_json=result.model_dump_json(),
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return DiagnosisResponse(
        record_id=record.id,
        mode=mode,
        rag_sources=rag.sources,
        result=result,
    )


@router.post("/{record_id}/feedback")
def submit_feedback(record_id: int, payload: FeedbackPayload, db: Session = Depends(get_db)):
    """Record user feedback on diagnosis helpfulness."""
    record = db.query(DiagnosisRecord).filter(DiagnosisRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="رکورد تشخیص یافت نشد.")
    record.user_feedback_helpful = payload.helpful
    db.commit()
    return {"status": "saved", "record_id": record_id, "helpful": payload.helpful}
