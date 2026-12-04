from dataclasses import dataclass
from pathlib import Path
from PIL import Image


@dataclass
class LeafVisualMetrics:
    """Color and texture ratios extracted from a plant leaf/pot photo."""

    green_ratio: float
    yellow_ratio: float
    brown_ratio: float
    white_patch_ratio: float
    dark_rot_ratio: float
    inferred_symptom_keywords: list[str]
    summary_fa: str


def analyze_plant_image(image_path: Path) -> LeafVisualMetrics:
    """Analyze RGB pixels of an uploaded plant photo to detect chlorosis, necrosis, rot, or white pests."""
    with Image.open(image_path) as img:
        rgb = img.convert("RGB")
        rgb.thumbnail((256, 256))
        pixels = list(rgb.get_flattened_data() if hasattr(rgb, "get_flattened_data") else rgb.getdata())

    total = len(pixels) or 1
    green_count = 0
    yellow_count = 0
    brown_count = 0
    white_count = 0
    dark_count = 0

    for r, g, b in pixels:
        # Healthy leaf green
        if g > r + 15 and g > b + 15 and g > 50:
            green_count += 1
        # Yellowing / chlorosis
        elif r > 140 and g > 130 and b < 110 and abs(r - g) < 55:
            yellow_count += 1
        # Brown / dry tip / necrosis
        elif r > 90 and 40 < g < 130 and b < 90 and r > g > b:
            brown_count += 1
        # White powdery mildew or mealybug patches (excluding bright background sky/wall if moderate)
        elif r > 215 and g > 215 and b > 215:
            white_count += 1
        # Very dark / rot spots
        elif r < 45 and g < 45 and b < 45:
            dark_count += 1

    green_ratio = round((green_count / total) * 100, 1)
    yellow_ratio = round((yellow_count / total) * 100, 1)
    brown_ratio = round((brown_count / total) * 100, 1)
    white_ratio = round((white_count / total) * 100, 1)
    dark_ratio = round((dark_count / total) * 100, 1)

    keywords: list[str] = []
    observations: list[str] = []

    if yellow_ratio >= 8.0:
        keywords.extend(["زرد", "کلروز", "آبیاری"])
        observations.append(f"زردی برگ ({yellow_ratio}٪ از سطح تصویر)")
    if brown_ratio >= 6.0:
        keywords.extend(["قهوه‌ای", "خشک", "آفتاب"])
        observations.append(f"لکه یا خشکی قهوه‌ای ({brown_ratio}٪)")
    if dark_ratio >= 12.0 and green_ratio < 35.0:
        keywords.extend(["پوسیدگی", "سیاه", "ریشه"])
        observations.append(f"نواحی تیره مشکوک به پوسیدگی ({dark_ratio}٪)")
    if 4.0 <= white_ratio <= 25.0 and green_ratio >= 20.0:
        keywords.extend(["سفید", "شپشک", "تار"])
        observations.append(f"نقاط سفید روی شاخ‌وبرگ ({white_ratio}٪)")

    if not observations:
        observations.append(f"بافت سبز غالب ({green_ratio}٪) بدون لکه شدید رنگی")

    summary = "تحلیل بصری تصویر: " + "، ".join(observations) + "."
    return LeafVisualMetrics(
        green_ratio=green_ratio,
        yellow_ratio=yellow_ratio,
        brown_ratio=brown_ratio,
        white_patch_ratio=white_ratio,
        dark_rot_ratio=dark_ratio,
        inferred_symptom_keywords=keywords,
        summary_fa=summary,
    )
