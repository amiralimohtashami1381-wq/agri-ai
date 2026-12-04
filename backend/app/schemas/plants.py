from datetime import datetime
from pydantic import BaseModel, Field


class SubstrateNutritionOut(BaseModel):
    soil_mix: str
    ph_range: str
    fertilizer_type: str
    fertilizer_schedule_growth: str
    fertilizer_schedule_dormant: str

    model_config = {"from_attributes": True}


class PlantSpeciesOut(BaseModel):
    id: int
    persian_name: str
    scientific_name: str
    market_aliases: str
    category: str
    light_requirement: str
    temperature_range: str
    humidity_requirement: str
    watering_interval_summer_days: int
    watering_interval_winter_days: int
    toxic_to_pets: bool
    propagation_method: str = ""
    repotting_guide: str = ""
    pruning_guide: str = ""
    common_pests_diseases: str = ""
    notes: str
    substrate: SubstrateNutritionOut | None = None

    model_config = {"from_attributes": True}


class UserPlantCreate(BaseModel):
    species_id: int | None = None
    nickname: str = Field(min_length=1, max_length=120)
    pot_material: str = Field(default="پلاستیکی")
    light_direction: str = Field(default="جنوبی با نور فیلترشده")


class ReminderOut(BaseModel):
    id: int
    user_plant_id: int
    task_type: str
    title: str
    interval_days: int
    next_due_at: datetime
    is_active: bool

    model_config = {"from_attributes": True}


class UserPlantOut(BaseModel):
    id: int
    user_id: int
    species_id: int | None
    nickname: str
    pot_material: str
    light_direction: str
    image_url: str | None
    last_watered_at: datetime | None
    created_at: datetime
    reminders: list[ReminderOut] = []

    model_config = {"from_attributes": True}


class DiagnosisHistoryOut(BaseModel):
    id: int
    user_plant_id: int | None
    plant_name: str
    primary_diagnosis: str
    confidence_percent: int
    alternative_diagnosis: str | None
    user_notes: str
    created_at: datetime

    model_config = {"from_attributes": True}
