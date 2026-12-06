from app.api.ai import router as ai_router
import asyncio
from contextlib import asynccontextmanager
from app.api.risk import router as risk_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import (
    connect_to_mongodb,
    close_mongodb_connection,
)
from app.api.sensor import router as sensor_router
from app.services.firebase_sync import firebase_sync_loop


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongodb()

    sync_task = asyncio.create_task(firebase_sync_loop())

    print("COLDCHAIN-3D Firebase synchronization is running.")

    try:
        yield
    finally:
        sync_task.cancel()

        try:
            await sync_task
        except asyncio.CancelledError:
            pass

        await close_mongodb_connection()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.API_VERSION,
    description="Intelligent Cold Chain Monitoring and Predictive Logistics Platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(sensor_router)
app.include_router(ai_router)
app.include_router(risk_router)


@app.get("/")
async def root():
    return {
        "project": "COLDCHAIN-3D",
        "status": "online",
        "message": "Cold Chain API is running",
    }


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "COLDCHAIN-3D API",
    }
