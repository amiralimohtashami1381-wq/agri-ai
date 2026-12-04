from datetime import datetime, timedelta

HUMID_CITIES = {"رشت", "ساری", "انزلی", "لاهیجان", "گرگان", "بندرعباس", "بوشهر", "آبادان"}
DRY_WARM_CITIES = {"یزد", "کرمان", "اهواز", "زاهدان", "قم", "کاشان"}


def get_current_iran_season(now: datetime | None = None) -> str:
    """Approximate season in Iran based on month."""
    month = (now or datetime.utcnow()).month
    if month in (3, 4, 5):
        return "بهار"
    if month in (6, 7, 8):
        return "تابستان"
    if month in (9, 10, 11):
        return "پاییز"
    return "زمستان"


def calculate_watering_interval(
    summer_days: int,
    winter_days: int,
    pot_material: str = "پلاستیکی",
    city: str = "تهران",
    now: datetime | None = None,
) -> int:
    """Adjust watering interval for season, pot material, and Iranian city climate."""
    season = get_current_iran_season(now)
    if season in ("تابستان",):
        base = summer_days
    elif season in ("زمستان",):
        base = winter_days
    else:
        base = round((summer_days + winter_days) / 2)

    if "سفالی" in pot_material:
        base = max(2, round(base * 0.8))

    if city in HUMID_CITIES:
        base = round(base * 1.2)
    elif city in DRY_WARM_CITIES:
        base = max(2, round(base * 0.85))

    return max(2, base)


def next_due_date(interval_days: int, now: datetime | None = None) -> datetime:
    """Return next reminder datetime."""
    return (now or datetime.utcnow()) + timedelta(days=interval_days)
