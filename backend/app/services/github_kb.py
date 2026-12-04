import json
import time
from pathlib import Path
from types import SimpleNamespace

import httpx

from app.config import get_settings

_CACHE_TTL_SECONDS = 300  # 5 minutes
_kb_cache: dict = {}
_kb_cache_time: float = 0.0
_kb_source: str = "uninitialized"


def _local_kb_path() -> Path:
    return Path(__file__).resolve().parents[3] / "github-data" / "knowledge-base.json"


def get_live_knowledge_base(force_refresh: bool = False) -> tuple[dict, str]:
    """Fetch knowledge-base.json from GitHub Raw URL (with 5-min cache) or local fallback."""
    global _kb_cache, _kb_cache_time, _kb_source

    now = time.time()
    if not force_refresh and _kb_cache and (now - _kb_cache_time) < _CACHE_TTL_SECONDS:
        return _kb_cache, _kb_source

    settings = get_settings()
    if settings.github_kb_url:
        try:
            resp = httpx.get(settings.github_kb_url, timeout=10.0)
            resp.raise_for_status()
            data = resp.json()
            if isinstance(data, dict) and "plants" in data:
                _kb_cache = data
                _kb_cache_time = now
                _kb_source = "github_remote"
                return _kb_cache, _kb_source
        except Exception:
            if _kb_cache:
                return _kb_cache, f"{_kb_source}_cached"

    local_path = _local_kb_path()
    if local_path.exists():
        _kb_cache = json.loads(local_path.read_text(encoding="utf-8"))
        _kb_cache_time = now
        _kb_source = "github_data_local"
        return _kb_cache, _kb_source

    return {"plants": [], "disorders": []}, "empty"


def dict_to_plant_obj(item: dict) -> SimpleNamespace:
    """Convert a JSON plant entry into an object compatible with ai_core and rag."""
    substrate = SimpleNamespace(
        soil_mix=item.get("soil_mix", ""),
        ph_range=item.get("ph_range", ""),
        fertilizer_type=item.get("fertilizer_type", ""),
        fertilizer_schedule_growth=item.get("fertilizer_schedule_growth", ""),
        fertilizer_schedule_dormant=item.get("fertilizer_schedule_dormant", ""),
    )
    return SimpleNamespace(
        persian_name=item.get("persian_name", ""),
        scientific_name=item.get("scientific_name", ""),
        market_aliases=item.get("market_aliases", ""),
        category=item.get("category", ""),
        light_requirement=item.get("light_requirement", ""),
        temperature_range=item.get("temperature_range", ""),
        humidity_requirement=item.get("humidity_requirement", ""),
        watering_interval_summer_days=item.get("watering_interval_summer_days", 7),
        watering_interval_winter_days=item.get("watering_interval_winter_days", 14),
        toxic_to_pets=item.get("toxic_to_pets", False),
        propagation_method=item.get("propagation_method", ""),
        repotting_guide=item.get("repotting_guide", ""),
        pruning_guide=item.get("pruning_guide", ""),
        common_pests_diseases=item.get("common_pests_diseases", ""),
        notes=item.get("notes", ""),
        substrate=substrate,
    )


def dict_to_disorder_obj(item: dict) -> SimpleNamespace:
    """Convert a JSON disorder entry into an object compatible with ai_core and rag."""
    protocol = SimpleNamespace(
        immediate_steps=item.get("immediate_steps", ""),
        organic_home_remedy=item.get("organic_home_remedy", ""),
        iran_market_products=item.get("iran_market_products", ""),
        safe_indoor_dosage=item.get("safe_indoor_dosage", ""),
        prevention_tips=item.get("prevention_tips", ""),
    )
    return SimpleNamespace(
        name_fa=item.get("name_fa", ""),
        disorder_type=item.get("disorder_type", ""),
        visual_symptoms=item.get("visual_symptoms", ""),
        environmental_causes=item.get("environmental_causes", ""),
        protocols=[protocol],
    )
