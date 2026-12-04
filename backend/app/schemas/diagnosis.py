from pydantic import BaseModel, Field


class DiagnosisRequestContext(BaseModel):
    """Structured supplementary context sent alongside the plant image or description."""

    plant_hint: str = Field(default="", description="حدس یا نام گیاه از طرف کاربر")
    symptoms_text: str = Field(default="", description="شرح علائم مشاهده‌شده")
    watering_info: str = Field(default="", description="وضعیت و فاصله آبیاری")
    light_info: str = Field(default="", description="جهت پنجره و میزان نور")
    recent_changes: str = Field(default="", description="تعویض گلدان، کوددهی یا جابه‌جایی اخیر")
    user_plant_id: int | None = Field(default=None, description="شناسه گلدان در لیست من")


class DiagnosisStructuredResult(BaseModel):
    """Standard 5-part AGRI AI output schema (plus conversational chat support)."""

    is_conversational: bool = Field(
        default=False, description="آیا پیام کاربر گفت‌وگوی روزمره است؟"
    )
    conversational_reply: str | None = Field(
        default=None, description="پاسخ محاوره‌ای و دوستانه در صورت گفت‌وگوی عادی"
    )
    plant_name: str = Field(description="نام گیاه شناسایی‌شده")
    primary_diagnosis: str = Field(description="تشخیص اصلی عارضه یا آفت/بیماری")
    confidence_percent: int = Field(ge=0, le=100, description="درصد اطمینان تشخیص اصلی (۰ تا ۱۰۰)")
    alternative_diagnosis: str | None = Field(
        default=None, description="احتمال جایگزین در صورت هم‌پوشانی علائم یا کیفیت پایین تصویر"
    )
    needs_expert_referral: bool = Field(
        default=False, description="آیا نیاز به بررسی کارشناسی یا آزمایشگاهی دارد؟"
    )
    probable_cause: str = Field(description="علت احتمالی و توضیح کوتاه و فنی از مکانیزم بروز مشکل")
    immediate_actions: list[str] = Field(description="اقدامات فوری که کاربر باید بلافاصله انجام دهد")
    care_and_prevention: str = Field(
        description="برنامه نگهداری و پیشگیری شامل آبیاری، نور، بستر، تغذیه و محصولات مجاز بازار ایران"
    )
    follow_up_questions: list[str] = Field(
        default_factory=list,
        max_length=3,
        description="حداکثر ۳ سوال کوتاه و کاربردی برای تکمیل تشخیص",
    )


class DiagnosisResponse(BaseModel):
    """API response wrapping the structured diagnosis and saved record ID."""

    record_id: int
    mode: str = Field(description="gemini_vision | rag_fallback")
    rag_sources: list[str] = Field(default_factory=list)
    result: DiagnosisStructuredResult
