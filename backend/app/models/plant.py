from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class PlantSpecies(Base):
    """Master catalog of houseplants common in Iran (MVP: 25 species)."""

    __tablename__ = "plant_species"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    persian_name: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    scientific_name: Mapped[str] = mapped_column(String(150), index=True)
    market_aliases: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(String(60))  # مقاوم، نیم‌سایه، نورپسند
    light_requirement: Mapped[str] = mapped_column(Text)
    temperature_range: Mapped[str] = mapped_column(String(80))
    humidity_requirement: Mapped[str] = mapped_column(String(80))
    watering_interval_summer_days: Mapped[int] = mapped_column(Integer, default=7)
    watering_interval_winter_days: Mapped[int] = mapped_column(Integer, default=14)
    toxic_to_pets: Mapped[bool] = mapped_column(Boolean, default=False)
    propagation_method: Mapped[str] = mapped_column(Text, default="")
    repotting_guide: Mapped[str] = mapped_column(Text, default="")
    pruning_guide: Mapped[str] = mapped_column(Text, default="")
    common_pests_diseases: Mapped[str] = mapped_column(Text, default="")
    notes: Mapped[str] = mapped_column(Text, default="")

    substrate: Mapped["SubstrateNutrition | None"] = relationship(
        back_populates="plant", uselist=False, cascade="all, delete-orphan"
    )
    disorders: Mapped[list["DisorderCatalog"]] = relationship(
        back_populates="plant", cascade="all, delete-orphan"
    )


class SubstrateNutrition(Base):
    """Soil mix, pH, and Iranian-market fertilizer schedule for a plant."""

    __tablename__ = "substrate_nutrition"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    plant_id: Mapped[int] = mapped_column(ForeignKey("plant_species.id"), unique=True)
    soil_mix: Mapped[str] = mapped_column(Text)
    ph_range: Mapped[str] = mapped_column(String(40))
    fertilizer_type: Mapped[str] = mapped_column(Text)
    fertilizer_schedule_growth: Mapped[str] = mapped_column(Text)
    fertilizer_schedule_dormant: Mapped[str] = mapped_column(Text)

    plant: Mapped["PlantSpecies"] = relationship(back_populates="substrate")


class DisorderCatalog(Base):
    """Known environmental, pest, fungal, or bacterial disorders."""

    __tablename__ = "disorder_catalog"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    plant_id: Mapped[int | None] = mapped_column(ForeignKey("plant_species.id"), nullable=True)
    name_fa: Mapped[str] = mapped_column(String(150), index=True)
    disorder_type: Mapped[str] = mapped_column(String(40))  # محیطی، آفت، قارچ، باکتری، تغذیه
    visual_symptoms: Mapped[str] = mapped_column(Text)
    environmental_causes: Mapped[str] = mapped_column(Text)

    plant: Mapped["PlantSpecies | None"] = relationship(back_populates="disorders")
    protocols: Mapped[list["ActionProtocol"]] = relationship(
        back_populates="disorder", cascade="all, delete-orphan"
    )


class ActionProtocol(Base):
    """Treatment and safe indoor product recommendations for the Iranian market."""

    __tablename__ = "action_protocol"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    disorder_id: Mapped[int] = mapped_column(ForeignKey("disorder_catalog.id"))
    immediate_steps: Mapped[str] = mapped_column(Text)
    organic_home_remedy: Mapped[str] = mapped_column(Text, default="")
    iran_market_products: Mapped[str] = mapped_column(Text, default="")
    safe_indoor_dosage: Mapped[str] = mapped_column(Text, default="")
    prevention_tips: Mapped[str] = mapped_column(Text)

    disorder: Mapped["DisorderCatalog"] = relationship(back_populates="protocols")
