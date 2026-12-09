import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from backend.app.config import settings
from backend.app.database import engine, Base, active_db_type
from backend.app.routers import (
    auth,
    locations,
    weather,
    traffic,
    predictions,
    routes,
    reports,
    saved_locations,
    analytics
)
from backend.app.services.ml_service import ensure_model_ready
from backend.scripts.init_db import init_and_seed_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_model_ready()
    init_and_seed_db()
    yield


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="TrafficIntel AI - Mobility & Congestion Intelligence API",
    description="Production-grade AI platform for urban traffic flow forecasting, route alternatives, and multi-horizon congestion prediction.",
    version="1.2.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

cors_kwargs = {
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}
if settings.CORS_ALLOW_ALL:
    cors_kwargs["allow_origin_regex"] = r"https?://.*"
    cors_kwargs["allow_credentials"] = True
else:
    cors_kwargs["allow_origins"] = settings.CORS_ORIGINS or ["*"]
    cors_kwargs["allow_credentials"] = "*" not in (settings.CORS_ORIGINS or [])

app.add_middleware(CORSMiddleware, **cors_kwargs)

app.include_router(auth.router, prefix="/api")
app.include_router(locations.router, prefix="/api")
app.include_router(weather.router, prefix="/api")
app.include_router(traffic.router, prefix="/api")
app.include_router(predictions.router, prefix="/api")
app.include_router(routes.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(saved_locations.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")

FRONTEND_DIR = PROJECT_ROOT / "frontend"

if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

    @app.get("/", include_in_schema=False)
    async def serve_index():
        return FileResponse(FRONTEND_DIR / "index.html")

    @app.get("/favicon.ico", include_in_schema=False)
    async def favicon():
        return Response(status_code=204)

    @app.get("/{page_name}.html", include_in_schema=False)
    async def serve_page(page_name: str):
        safe_name = Path(page_name).name
        page_file = FRONTEND_DIR / f"{safe_name}.html"
        if page_file.exists():
            return FileResponse(page_file)
        raise HTTPException(status_code=404, detail="Page not found")

    CSS_DIR = FRONTEND_DIR / "css"
    JS_DIR = FRONTEND_DIR / "js"
    if CSS_DIR.exists():
        app.mount("/css", StaticFiles(directory=str(CSS_DIR)), name="css")
    if JS_DIR.exists():
        app.mount("/js", StaticFiles(directory=str(JS_DIR)), name="js")
    app.mount("/frontend", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")

@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "active_db": active_db_type
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
