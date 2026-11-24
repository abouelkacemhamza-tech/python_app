import asyncio
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.db import ensure_main_schema
from app.middleware.auth_middleware import AuthMiddleware
from app.routers.auth import router as auth_router
from app.routers.user import router as user_router
from app.routers.academic_routes import (cohort_router, major_router, module_router,
                                         room_router, teacher_router)
from app.routers.generation_routes import router as generation_router
from app.routers.time_table_routes import router as time_table_router

log = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Make sure users / time_tables exist before any request reaches a route.
    ensure_main_schema()

    # The RL model (torch + stable-baselines3) is loaded lazily by timetablegen on the
    # first RL generation, so the API starts immediately. Set PRELOAD_MODEL=true to warm
    # it up at startup instead (blocks readiness for a few seconds).
    if os.getenv("PRELOAD_MODEL", "false").lower() in {"1", "true", "yes"}:
        from timetablegen import preload_model

        try:
            await asyncio.to_thread(preload_model)
            log.info("timetablegen model preloaded")
        except Exception as e:  # pragma: no cover - depends on the local torch install
            log.warning("model preload failed (%s); it will be loaded on first use", e)
    yield


app = FastAPI(title="Gestion des emplois du temps — timetablegen", lifespan=lifespan)

app.add_middleware(AuthMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health():
    return {"status": "ok", "generator": "timetablegen"}


app.include_router(auth_router, prefix="/api")
app.include_router(user_router, prefix="/api")
app.include_router(major_router, prefix="/api")
app.include_router(cohort_router, prefix="/api")
app.include_router(teacher_router, prefix="/api")
app.include_router(room_router, prefix="/api")
app.include_router(module_router, prefix="/api")
app.include_router(generation_router, prefix="/api")
app.include_router(time_table_router, prefix="/api")
