from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.routers import auth, diagnose, plants
from app.seed import seed_database

settings = get_settings()


def _ensure_sqlite_columns() -> None:
    """Safely add new columns to existing SQLite dev database if needed."""
    if not settings.database_url.startswith("sqlite"):
        return
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(users)"))}
        if cols:
            if "email" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN email VARCHAR(180)"))
            if "google_sub" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN google_sub VARCHAR(120)"))
            if "avatar_url" not in cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(300)"))

        plant_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(plant_species)"))}
        if plant_cols:
            if "propagation_method" not in plant_cols:
                conn.execute(text("ALTER TABLE plant_species ADD COLUMN propagation_method TEXT DEFAULT ''"))
            if "repotting_guide" not in plant_cols:
                conn.execute(text("ALTER TABLE plant_species ADD COLUMN repotting_guide TEXT DEFAULT ''"))
            if "pruning_guide" not in plant_cols:
                conn.execute(text("ALTER TABLE plant_species ADD COLUMN pruning_guide TEXT DEFAULT ''"))
            if "common_pests_diseases" not in plant_cols:
                conn.execute(text("ALTER TABLE plant_species ADD COLUMN common_pests_diseases TEXT DEFAULT ''"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database tables and seed Iranian houseplant catalog on startup."""
    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_columns()
    db = SessionLocal()
    try:
        seed_database(db)
        plants.sync_github_plants_to_db(db, refresh=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title="AGRI AI API",
    description="هسته هوشمند تشخیص و مشاوره تخصصی گیاهان آپارتمانی در ایران",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(settings.upload_dir)), name="uploads")

app.include_router(auth.router)
app.include_router(plants.router)
app.include_router(diagnose.router)


@app.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "app": settings.app_name,
        "ai_mode": "gemini_vision" if settings.gemini_api_key else "rag_fallback",
    }
