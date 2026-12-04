import json
from pathlib import Path

from google import genai
from google.genai import types

from app.config import get_settings
from app.schemas.diagnosis import DiagnosisRequestContext, DiagnosisStructuredResult
from app.services.rag import RagContext
from app.services.reminders import get_current_iran_season
from app.services.vision_local import LeafVisualMetrics, analyze_plant_image

AGRI_AI_SYSTEM_PROMPT = """شما هسته هوشمند تشخیص و مشاوره تخصصی برنامه AGRI AI در حوزه گیاهان آپارتمانی و نگهداری گیاهان در ایران هستید.

اصول عملکرد شما:
۱. دقت و شفافیت علمی: تشخیص را بر اساس شواهد بصری تصویر و اطلاعات تکمیلی کاربر (آبیاری، نور، خاک، دما، کود، تعویض گلدان) انجام دهید. هیچ‌گاه حدس را به جای واقعیت قطعی جا نزنید.
۲. ارزیابی سطح اطمینان: برای تشخیص اصلی یک درصد اطمینان تقریبی (۰ تا ۱۰۰٪) ذکر کنید. اگر علائم چندگانه هم‌پوشانی دارند یا کیفیت تصویر پایین است، گزینه دوم محتمل را نیز بنویسید و در صورت نیاز کاربر را به بررسی کارشناسی/آزمایشگاهی ارجاع دهید.
۳. تمایز عارضه محیطی از آفت و بیماری: در گیاهان آپارتمانی، خطاهای نگهداری (آبیاری بیش از حد، زهکشی ضعیف، خشکی هوا، تابش مستقیم یا کمبود نور، شوک دمایی یا کودی) بسیار رایج‌تر از آفات یا عوامل بیماری‌زا هستند. ابتدا این عوامل را بررسی کنید.
۴. تطبیق با بازار و اقلیم ایران: نام کودها، بسترها، قارچ‌کش‌ها و حشره‌کش‌های رایج و مجاز در بازار ایران را با دوز یا روش مصرف ایمن در فضای بسته خانه ذکر کنید. هنگام ارائه برنامه نگهداری یا آبیاری، فصل و اقلیم شهر کاربر را در نظر بگیرید.
۵. محدودیت پرسش تکمیلی: اگر اطلاعات کلیدی برای قطعیت تشخیص کم است، حداکثر ۳ سوال کوتاه، مشخص و کاربردی از کاربر بپرسید.

خروجی را دقیقاً مطابق اسکیمای JSON تعریف‌شده و به زبان فارسی روان و دقیق تولید کنید."""


def _build_user_prompt(ctx: DiagnosisRequestContext, rag: RagContext) -> str:
    season = get_current_iran_season()
    return (
        f"اطلاعات کاربر:\n"
        f"- فصل فعلی: {season}\n"
        f"- نام احتمالی گیاه از دید کاربر: {ctx.plant_hint or 'نامشخص'}\n"
        f"- شرح علائم: {ctx.symptoms_text or 'ارائه نشده'}\n"
        f"- وضعیت آبیاری: {ctx.watering_info or 'نامشخص'}\n"
        f"- وضعیت نور و پنجره: {ctx.light_info or 'نامشخص'}\n"
        f"- تغییرات اخیر (تعویض گلدان/کود/جابه‌جایی): {ctx.recent_changes or 'نامشخص'}\n\n"
        f"دانش مرجع بازیابی‌شده از پایگاه داده AGRI AI:\n"
        f"{rag.context_text or 'مورد مستقیمی یافت نشد؛ بر اساس اصول عمومی گیاهان آپارتمانی پاسخ دهید.'}"
    )


def detect_question_intent(text: str, has_image: bool) -> str:
    """Classify user query into conversational chat, propagation, repotting, pruning, fertilizer, care, or diagnosis."""
    if has_image:
        return "diagnosis"
    t = text.strip()
    if any(k in t for k in ("سلام", "درود", "صبح بخیر", "عصر بخیر", "شب بخیر", "خوبی", "چطوری", "احوال")):
        if len(t.split()) <= 6 and not any(
            p in t for p in ("زرد", "بیمار", "تکثیر", "کود", "خاک", "آفت", "خشک", "پوسید")
        ):
            return "greeting"
    if any(k in t for k in ("ممنون", "مرسی", "سپاس", "دستت درد نکنه", "متشکر")) and len(t.split()) <= 6:
        return "thanks"
    if any(k in t for k in ("چه کار", "چه کمکی", "چه گیاه", "قابلیت", "اسمت چیه", "کی هستی")):
        return "about_bot"
    if any(k in t for k in ("تکثیر", "قلمه", "پاجوش", "ریشه دار", "ریشه‌دار", "تقسیم بوته", "جوانه")):
        return "propagation"
    if any(k in t for k in ("تعویض گلدان", "عوض کردن گلدان", "سایز گلدان", "ترکیب خاک", "خاک مناسب")):
        return "repotting_soil"
    if any(k in t for k in ("هرس", "سرزنی", "کوتاه کردن", "ببرم", "قیچی")):
        return "pruning"
    if any(k in t for k in ("کود", "تغذیه", "تقویت", "سه بیست", "هیومیک", "آهن")):
        return "fertilizer"
    if any(k in t for k in ("سمی", "حیوان", "گربه", "سگ", "نور", "آبیاری", "رطوبت", "دما", "نگهداری")) and not any(
        d in t for d in ("زرد", "قهوه", "لکه", "پوسید", "آفت", "شپشک", "کنه", "تار", "ریزش", "پژمرده", "خشک")
    ):
        return "care_environment"
    return "diagnosis"


def _rag_fallback_diagnosis(
    ctx: DiagnosisRequestContext,
    rag: RagContext,
    has_image: bool,
    visual: LeafVisualMetrics | None = None,
) -> DiagnosisStructuredResult:
    """Deterministic local processing center: intent classification + pixel analysis + GitHub/RAG."""
    plant = rag.matched_plant
    plant_name = (
        plant.persian_name
        if plant
        else (ctx.plant_hint or "گیاه آپارتمانی (نیازمند مشخص کردن نام گیاه)")
    )
    intent = detect_question_intent(ctx.symptoms_text, has_image)

    if intent == "greeting":
        return DiagnosisStructuredResult(
            is_conversational=True,
            conversational_reply="سلام! خیلی خوش آمدید 🌱 من حال و هوای گیاهی دارم و آماده کمک به شما هستم. هر سوالی درباره نگهداری، آبیاری، تکثیر، خاک یا سلامت گیاهانتان دارید بپرسید.",
            plant_name="گفت‌وگوی عمومی",
            primary_diagnosis="خوش‌آمدگویی",
            confidence_percent=100,
            probable_cause="",
            immediate_actions=[],
            care_and_prevention="",
            follow_up_questions=[],
        )

    if intent == "thanks":
        return DiagnosisStructuredResult(
            is_conversational=True,
            conversational_reply="خواهش می‌کنم! خوشحال شدم که تونستم کمکتون کنم 🌿 هر زمان دیگه هم سوالی داشتید در خدمتم.",
            plant_name="گفت‌وگوی عمومی",
            primary_diagnosis="پاسخ محاوره‌ای",
            confidence_percent=100,
            probable_cause="",
            immediate_actions=[],
            care_and_prevention="",
            follow_up_questions=[],
        )

    if intent == "about_bot":
        return DiagnosisStructuredResult(
            is_conversational=True,
            conversational_reply="من دستیار هوشمند AGRI AI هستم. می‌تونم درباره ۲۵ گیاه آپارتمانی محبوب (نور، آبیاری، خاک، کوددهی، تکثیر، هرس و تعویض گلدان) راهنماییتون کنم و با بررسی عکس برگ یا گیاه، بیماری‌ها و آفات رو تشخیص بدم.",
            plant_name="گفت‌وگوی عمومی",
            primary_diagnosis="معرفی دستیار",
            confidence_percent=100,
            probable_cause="",
            immediate_actions=[],
            care_and_prevention="",
            follow_up_questions=[],
        )

    # If neither a known plant nor any known disorder/symptom matched and no image was sent -> polite apology
    if not plant and not rag.has_disorder_match and not has_image:
        return DiagnosisStructuredResult(
            plant_name=ctx.plant_hint or "نامشخص",
            primary_diagnosis="مورد در پایگاه دانش فعلی یافت نشد",
            confidence_percent=0,
            alternative_diagnosis=None,
            needs_expert_referral=False,
            probable_cause="پوزش می‌طلبم؛ پاسخ دقیق برای این سوال در حال حاضر در دسترس نیست و در آپدیت‌های بعدی این قابلیت‌ها به برنامه افزوده می‌شود.",
            immediate_actions=[
                "می‌توانید نام یکی از ۲۵ گیاه موجود در بخش دانشنامه را در سوال خود ذکر کنید.",
                "اگر سوال شما درباره بیماری یا آفت گیاه است، یک عکس واضح از برگ یا کل گیاه ارسال کنید.",
            ],
            care_and_prevention="برای مشاهده فهرست گیاهان پشتیبانی‌شده در نسخه فعلی، به تب دانشنامه مراجعه کنید.",
            follow_up_questions=[
                "نام دقیق گیاه شما چیست؟",
                "آیا می‌توانید یک عکس از برگ یا ساقه گیاه ارسال کنید؟",
            ],
        )

    if plant and intent == "propagation":
        return DiagnosisStructuredResult(
            plant_name=plant.persian_name,
            primary_diagnosis=f"راهنمای تکثیر {plant.persian_name}",
            confidence_percent=92,
            alternative_diagnosis=None,
            needs_expert_referral=False,
            probable_cause=plant.propagation_method or "تکثیر از طریق قلمه ساقه یا تقسیم بوته در بهار انجام می‌شود.",
            immediate_actions=[
                "ابزار برش (چاقو یا قیچی) را با الکل ضدعفونی کنید.",
                "بهترین زمان تکثیر فصل بهار و اوایل تابستان در دمای ۲۰ تا ۲۵ درجه است.",
                "از بستر سبک و استریل (پیت‌ماس + پرلیت) یا آب بدون کلر استفاده کنید.",
            ],
            care_and_prevention=f"پس از تکثیر در نور غیرمستقیم قرار دهید. نکته: {plant.notes}",
            follow_up_questions=["آیا قصد تکثیر در آب را دارید یا در خاک؟"],
        )

    if plant and intent == "repotting_soil":
        soil_info = plant.substrate.soil_mix if plant.substrate else "پیت‌ماس + پرلیت"
        ph_info = plant.substrate.ph_range if plant.substrate else "۶.۰ تا ۷.۰"
        return DiagnosisStructuredResult(
            plant_name=plant.persian_name,
            primary_diagnosis=f"راهنمای خاک و تعویض گلدان {plant.persian_name}",
            confidence_percent=92,
            alternative_diagnosis=None,
            needs_expert_referral=False,
            probable_cause=plant.repotting_guide or "تعویض گلدان در بهار و فقط یک سایز بزرگ‌تر انجام شود.",
            immediate_actions=[
                f"ترکیب خاک استاندارد: {soil_info}",
                f"محدوده pH مناسب: {ph_info}",
                "حتماً از گلدان دارای سوراخ زهکشی باز استفاده کنید.",
            ],
            care_and_prevention=f"پس از تعویض گلدان تا یک هفته کوددهی نکنید. {plant.notes}",
            follow_up_questions=["آیا ریشه‌ها از کف گلدان فعلی بیرون زده‌اند؟"],
        )

    if plant and intent == "pruning":
        return DiagnosisStructuredResult(
            plant_name=plant.persian_name,
            primary_diagnosis=f"راهنمای هرس {plant.persian_name}",
            confidence_percent=90,
            alternative_diagnosis=None,
            needs_expert_referral=False,
            probable_cause=plant.pruning_guide or "هرس شاخه‌های خشک و زرد به تهویه و رشد بهتر کمک می‌کند.",
            immediate_actions=[
                "تیغه قیچی باغبانی را پیش از برش با الکل ۷۰٪ استریل کنید.",
                "برش را با زاویه ۴۵ درجه و بالای گره برگ انجام دهید.",
            ],
            care_and_prevention=f"بهترین زمان هرس فرم‌دهی اوایل بهار است. {plant.notes}",
            follow_up_questions=[],
        )

    if plant and intent == "fertilizer" and plant.substrate:
        return DiagnosisStructuredResult(
            plant_name=plant.persian_name,
            primary_diagnosis=f"برنامه کوددهی و تغذیه {plant.persian_name}",
            confidence_percent=92,
            alternative_diagnosis=None,
            needs_expert_referral=False,
            probable_cause=f"کود مناسب: {plant.substrate.fertilizer_type}",
            immediate_actions=[
                f"در فصل رشد (بهار و تابستان): {plant.substrate.fertilizer_schedule_growth}",
                f"در فصل رکود (پاییز و زمستان): {plant.substrate.fertilizer_schedule_dormant}",
            ],
            care_and_prevention="هرگز روی خاک کاملاً خشک کود ندهید؛ ابتدا کمی آبیاری ساده انجام دهید تا ریشه نسوزد.",
            follow_up_questions=[],
        )

    if plant and intent == "care_environment":
        toxicity = "بله، برای حیوانات خانگی و کودکان سمی است." if plant.toxic_to_pets else "خیر، سمی نیست."
        return DiagnosisStructuredResult(
            plant_name=plant.persian_name,
            primary_diagnosis=f"شرایط استاندارد نگهداری {plant.persian_name}",
            confidence_percent=94,
            alternative_diagnosis=None,
            needs_expert_referral=False,
            probable_cause=f"نور: {plant.light_requirement} | دما: {plant.temperature_range} | رطوبت: {plant.humidity_requirement}",
            immediate_actions=[
                f"آبیاری تابستان: هر {plant.watering_interval_summer_days} روز | زمستان: هر {plant.watering_interval_winter_days} روز",
                f"وضعیت سمیت: {toxicity}",
            ],
            care_and_prevention=f"آفات و بیماری‌های شایع این گیاه: {plant.common_pests_diseases}\nنکته: {plant.notes}",
            follow_up_questions=[],
        )

    primary = rag.matched_disorders[0] if rag.matched_disorders else None
    secondary = rag.matched_disorders[1] if len(rag.matched_disorders) > 1 else None

    confidence = 78 if (plant and (ctx.symptoms_text or visual)) else 60
    if not has_image and not ctx.symptoms_text:
        confidence = 35

    proto = primary.protocols[0] if (primary and primary.protocols) else None
    immediate_actions = (
        [step.strip() for step in proto.immediate_steps.split("؛") if step.strip()]
        if proto
        else [
            "رطوبت خاک را تا عمق ۴ سانتی‌متری بررسی کنید و از باز بودن سوراخ زهکشی مطمئن شوید.",
            "زیر و روی برگ‌ها را از نظر وجود آفت یا لکه با نور مناسب بررسی کنید.",
        ]
    )

    care_parts = []
    if rag.matched_plant:
        care_parts.append(
            f"نور: {rag.matched_plant.light_requirement} | "
            f"آبیاری تابستان هر {rag.matched_plant.watering_interval_summer_days} روز و "
            f"زمستان هر {rag.matched_plant.watering_interval_winter_days} روز."
        )
        if rag.matched_plant.substrate:
            care_parts.append(
                f"بستر پیشنهادی: {rag.matched_plant.substrate.soil_mix} | "
                f"تغذیه: {rag.matched_plant.substrate.fertilizer_type}"
            )
    if proto:
        care_parts.append(
            f"محصولات مجاز بازار ایران: {proto.iran_market_products} ({proto.safe_indoor_dosage}). "
            f"پیشگیری: {proto.prevention_tips}"
        )

    questions = []
    if not has_image and intent == "diagnosis":
        questions.append("لطفاً برای تشخیص دقیق‌تر بیماری یا آفت، یک عکس واضح از برگ یا بخش آسیب‌دیده گیاه ارسال کنید.")
    if not ctx.watering_info:
        questions.append("آخرین بار چه زمانی آبیاری کرده‌اید و آیا سطح خاک اکنون مرطوب است؟")
    if not ctx.light_info and len(questions) < 3:
        questions.append("فاصله گیاه تا پنجره و جهت نور (شمالی/جنوبی/شرقی/غربی) چیست؟")
    if not ctx.recent_changes and len(questions) < 3:
        questions.append("آیا در یک ماه اخیر تعویض گلدان، جابه‌جایی یا کوددهی داشته‌اید؟")

    visual_note = f"{visual.summary_fa} " if visual else ""

    return DiagnosisStructuredResult(
        plant_name=plant_name,
        primary_diagnosis=primary.name_fa if primary else "تنش محیطی (آبیاری یا نور نامناسب)",
        confidence_percent=confidence,
        alternative_diagnosis=secondary.name_fa if secondary else None,
        needs_expert_referral=confidence < 50,
        probable_cause=(
            f"{visual_note}{primary.environmental_causes}"
            if primary
            else f"{visual_note}اختلال در تعادل آب، نور یا تهویه خاک در فضای بسته آپارتمان."
        ),
        immediate_actions=immediate_actions,
        care_and_prevention="\n".join(care_parts)
        or "آبیاری را فقط پس از خشک شدن ۳ سانتی‌متر رویی خاک انجام دهید و گیاه را در نور غیرمستقیم قرار دهید.",
        follow_up_questions=questions[:3],
    )


def run_diagnosis(
    ctx: DiagnosisRequestContext,
    rag: RagContext,
    image_path: Path | None = None,
    user_api_key: str | None = None,
    visual_metrics: LeafVisualMetrics | None = None,
) -> tuple[DiagnosisStructuredResult, str]:
    """Run Gemini multimodal diagnosis or local processing center (pixel analysis + RAG)."""
    settings = get_settings()
    visual = visual_metrics
    if visual is None and image_path and image_path.exists():
        try:
            visual = analyze_plant_image(image_path)
        except Exception:
            visual = None

    effective_key = (user_api_key or "").strip() or settings.gemini_api_key.strip()
    if not effective_key:
        return (
            _rag_fallback_diagnosis(ctx, rag, has_image=image_path is not None, visual=visual),
            "local_processing_center",
        )

    try:
        client = genai.Client(api_key=effective_key)
        contents: list[object] = [_build_user_prompt(ctx, rag)]
        if image_path and image_path.exists():
            image_bytes = image_path.read_bytes()
            mime = "image/png" if image_path.suffix.lower() == ".png" else "image/jpeg"
            contents.append(types.Part.from_bytes(data=image_bytes, mime_type=mime))

        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=AGRI_AI_SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=DiagnosisStructuredResult,
                temperature=0.2,
            ),
        )
        parsed = DiagnosisStructuredResult.model_validate(json.loads(response.text))
        return parsed, "gemini_vision_user_key" if (user_api_key or "").strip() else "gemini_vision"
    except Exception as exc:
        if (user_api_key or "").strip():
            raise ValueError(f"توکن Gemini شما نامعتبر است یا خطای اتصال رخ داد: {exc}") from exc
        return _rag_fallback_diagnosis(ctx, rag, has_image=image_path is not None), "rag_fallback"
