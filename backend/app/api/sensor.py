
from fastapi import APIRouter, HTTPException, Query, Header
from pydantic import BaseModel, Field
from typing import Literal
import secrets
from datetime import datetime, timezone

from app.schemas.sensor import SensorReading
from app.core.config import settings
from app.core.database import get_database

router = APIRouter(prefix="/api/sensor", tags=["Sensor"])

CONTROL_ID = "temperature_mode"


class ManualTemperatureReading(BaseModel):
    temperature: float = Field(ge=-50, le=100)


class TemperatureModeRequest(BaseModel):
    mode: Literal["MANUAL", "ESP32"]


async def get_temperature_mode(db):
    control = await db["sensor_control"].find_one({"_id": CONTROL_ID})
    return control.get("mode", "ESP32") if control else "ESP32"


def get_temperature_status(temperature: float) -> str:
    if temperature < settings.TEMP_MIN:
        return "TOO_COLD"
    if temperature > settings.TEMP_MAX:
        return "TOO_HOT"
    return "SAFE"


@router.post("/readings")
async def receive_reading(
    reading: SensorReading,
    x_api_key: str = Header(default="")
):
    if not secrets.compare_digest(x_api_key, settings.SENSOR_API_KEY):
        raise HTTPException(
            status_code=401,
            detail="Invalid or missing API key"
        )

    db = get_database()
    temperature_status = get_temperature_status(reading.temperature)

    reading_data = reading.model_dump()
    reading_data["temperature_status"] = temperature_status
    reading_data["received_at"] = datetime.now(timezone.utc)
    reading_data["source"] = "ESP32"

    result = await db["sensor_readings"].insert_one(reading_data)

    return {
        "success": True,
        "message": "Sensor reading saved successfully",
        "inserted_id": str(result.inserted_id),
        "data": {
            **reading.model_dump(mode="json"),
            "temperature_status": temperature_status,
            "source": "ESP32",
        },
    }


@router.post("/manual-readings")
async def receive_manual_reading(reading: ManualTemperatureReading):
    db = get_database()
    now = datetime.now(timezone.utc)

    temperature_status = get_temperature_status(reading.temperature)

    await db["sensor_control"].update_one(
        {"_id": CONTROL_ID},
        {
            "$set": {
                "mode": "MANUAL",
                "updated_at": now,
            }
        },
        upsert=True,
    )

    reading_data = {
        "device_id": "MANUAL_TEST",
        "temperature": reading.temperature,
        "timestamp": now,
        "received_at": now,
        "sensor_status": "ONLINE",
        "temperature_status": temperature_status,
        "source": "MANUAL",
    }

    result = await db["sensor_readings"].insert_one(reading_data)

    return {
        "success": True,
        "message": "Manual temperature reading saved successfully",
        "inserted_id": str(result.inserted_id),
        "mode": "MANUAL",
        "data": {
            **reading_data,
            "_id": str(result.inserted_id),
            "timestamp": now.isoformat(),
            "received_at": now.isoformat(),
        },
    }


@router.post("/mode")
async def set_temperature_mode(request: TemperatureModeRequest):
    db = get_database()
    now = datetime.now(timezone.utc)

    await db["sensor_control"].update_one(
        {"_id": CONTROL_ID},
        {
            "$set": {
                "mode": request.mode,
                "updated_at": now,
            }
        },
        upsert=True,
    )

    return {
        "success": True,
        "mode": request.mode,
        "message": (
            "Manual temperature control activated."
            if request.mode == "MANUAL"
            else "Live ESP32 monitoring resumed."
        ),
    }


@router.get("/latest")
async def get_latest_reading():
    db = get_database()
    mode = await get_temperature_mode(db)

    query = (
        {"source": "MANUAL"}
        if mode == "MANUAL"
        else {"source": {"$ne": "MANUAL"}}
    )

    reading = await db["sensor_readings"].find_one(
        query,
        sort=[("received_at", -1)],
    )

    if reading is None:
        raise HTTPException(
            status_code=404,
            detail="No sensor readings found for the selected mode"
        )

    reading["_id"] = str(reading["_id"])

    if isinstance(reading.get("received_at"), datetime):
        reading["received_at"] = reading["received_at"].isoformat()

    if isinstance(reading.get("timestamp"), datetime):
        reading["timestamp"] = reading["timestamp"].isoformat()

    return {
        "success": True,
        "mode": mode,
        "data": reading,
    }


@router.get("/history")
async def get_sensor_history(
    limit: int = Query(default=50, ge=1, le=1000)
):
    db = get_database()

    cursor = (
        db["sensor_readings"]
        .find()
        .sort("received_at", -1)
        .limit(limit)
    )

    readings = await cursor.to_list(length=limit)

    for reading in readings:
        reading["_id"] = str(reading["_id"])

        if isinstance(reading.get("received_at"), datetime):
            reading["received_at"] = reading["received_at"].isoformat()

        if isinstance(reading.get("timestamp"), datetime):
            reading["timestamp"] = reading["timestamp"].isoformat()

    return {
        "success": True,
        "count": len(readings),
        "data": readings,
    }


@router.get("/statistics")
async def get_sensor_statistics():
    db = get_database()

    pipeline = [
        {
            "$group": {
                "_id": None,
                "total_readings": {"$sum": 1},
                "average_temperature": {"$avg": "$temperature"},
                "minimum_temperature": {"$min": "$temperature"},
                "maximum_temperature": {"$max": "$temperature"},
            }
        }
    ]

    result = await db["sensor_readings"].aggregate(pipeline).to_list(1)

    if not result:
        return {
            "success": True,
            "message": "No sensor data available",
            "data": None,
        }

    stats = result[0]
    stats.pop("_id", None)

    return {
        "success": True,
        "data": stats,
    }
