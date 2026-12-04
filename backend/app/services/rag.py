from dataclasses import dataclass
from sqlalchemy.orm import Session

from app.models.plant import DisorderCatalog, PlantSpecies


@dataclass
class RagContext:
    """Retrieved knowledge snippets and source labels for grounding AI output."""

    context_text: str
    sources: list[str]
    matched_plant: PlantSpecies | None
    matched_disorders: list[DisorderCatalog]


def retrieve_knowledge(
    db: Session,
    plant_hint: str = "",
    symptoms_text: str = "",
) -> RagContext:
    """Search PlantSpecies and DisorderCatalog for relevant Iranian houseplant knowledge."""
    query_text = f"{plant_hint} {symptoms_text}".strip()
    tokens = [t.strip() for t in query_text.replace("،", " ").split() if len(t.strip()) >= 2]

    matched_plant: PlantSpecies | None = None
    all_plants = db.query(PlantSpecies).all()
    best_plant_score = 0
    for plant in all_plants:
        haystack = f"{plant.persian_name} {plant.scientific_name} {plant.market_aliases}"
        score = sum(1 for tok in tokens if tok in haystack)
        if plant_hint and plant_hint in haystack:
            score += 5
        if score > best_plant_score:
            best_plant_score = score
            matched_plant = plant

    all_disorders = db.query(DisorderCatalog).all()
    scored_disorders: list[tuple[int, DisorderCatalog]] = []
    for disorder in all_disorders:
        haystack = (
            f"{disorder.name_fa} {disorder.disorder_type} "
            f"{disorder.visual_symptoms} {disorder.environmental_causes}"
        )
        score = sum(1 for tok in tokens if tok in haystack)
        if score > 0:
            scored_disorders.append((score, disorder))

    scored_disorders.sort(key=lambda item: item[0], reverse=True)
    matched_disorders = [d for _, d in scored_disorders[:3]]
    if not matched_disorders and all_disorders:
        # Default to top environmental disorders since environmental issues are most common
        matched_disorders = all_disorders[:2]

    sections: list[str] = []
    sources: list[str] = []

    if matched_plant:
        sources.append(f"شناسنامه گیاه: {matched_plant.persian_name}")
        sub = matched_plant.substrate
        sub_info = (
            f"ترکیب خاک: {sub.soil_mix} | pH: {sub.ph_range} | کود: {sub.fertilizer_type} "
            f"(فصل رشد: {sub.fertilizer_schedule_growth} | رکود: {sub.fertilizer_schedule_dormant})"
            if sub
            else ""
        )
        sections.append(
            f"[گیاه مرجع: {matched_plant.persian_name} ({matched_plant.scientific_name})]\n"
            f"نور: {matched_plant.light_requirement}\n"
            f"دما: {matched_plant.temperature_range} | رطوبت: {matched_plant.humidity_requirement}\n"
            f"آبیاری تابستان: هر {matched_plant.watering_interval_summer_days} روز | "
            f"زمستان: هر {matched_plant.watering_interval_winter_days} روز\n"
            f"تکثیر: {matched_plant.propagation_method}\n"
            f"تعویض گلدان: {matched_plant.repotting_guide}\n"
            f"هرس: {matched_plant.pruning_guide}\n"
            f"آفات و بیماری‌های رایج: {matched_plant.common_pests_diseases}\n"
            f"{sub_info}\nنکته کلیدی: {matched_plant.notes}"
        )

    for disorder in matched_disorders:
        sources.append(f"پروفایل عارضه: {disorder.name_fa}")
        proto = disorder.protocols[0] if disorder.protocols else None
        proto_text = (
            f"اقدام فوری: {proto.immediate_steps}\n"
            f"روش خانگی: {proto.organic_home_remedy}\n"
            f"محصولات بازار ایران: {proto.iran_market_products}\n"
            f"دوز ایمن خانگی: {proto.safe_indoor_dosage}\n"
            f"پیشگیری: {proto.prevention_tips}"
            if proto
            else ""
        )
        sections.append(
            f"[عارضه محتمل: {disorder.name_fa} ({disorder.disorder_type})]\n"
            f"علائم: {disorder.visual_symptoms}\n"
            f"علل محیطی: {disorder.environmental_causes}\n"
            f"{proto_text}"
        )

    return RagContext(
        context_text="\n\n".join(sections),
        sources=sources,
        matched_plant=matched_plant,
        matched_disorders=matched_disorders,
    )
