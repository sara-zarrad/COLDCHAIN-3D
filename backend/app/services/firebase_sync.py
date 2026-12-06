
import asyncio
import logging
from datetime import datetime, timezone

import httpx

from app.core.config import settings
from app.core.database import get_database

logger = logging.getLogger(__name__)


async def firebase_sync_loop():
    firebase_url = (
        settings.FIREBASE_DATABASE_URL.rstrip("/")
        + settings.FIREBASE_READ_PATH
        + ".json"
    )

    logger.info("Firebase synchronization started: %s", firebase_url)

    async with httpx.AsyncClient(timeout=10.0) as client:
        while True:
            try:
                response = await client.get(firebase_url)
                response.raise_for_status()

                readings = response.json()

                if isinstance(readings, dict):
                    db = get_database()
                    collection = db["sensor_readings"]

                    await collection.create_index(
                        "firebase_id",
                        unique=True,
                        sparse=True,
                    )

                    for firebase_id, reading in readings.items():
                        if not isinstance(reading, dict):
                            continue

                        temperature = reading.get("temperature")

                        if not isinstance(temperature, (int, float)):
                            continue

                        temperature_status = "SAFE"

                        if temperature < settings.TEMP_MIN:
                            temperature_status = "TOO_COLD"
                        elif temperature > settings.TEMP_MAX:
                            temperature_status = "TOO_HOT"

                        firebase_timestamp = reading.get("timestamp")
                        if isinstance(firebase_timestamp, (int, float)):
                            timestamp = datetime.fromtimestamp(
                                firebase_timestamp / 1000,
                                tz=timezone.utc,
                            )
                        else:
                            timestamp = datetime.now(timezone.utc)

                        document = {
                            "firebase_id": firebase_id,
                            "device_id": reading.get(
                                "device_id", "ESP32_COLDCHAIN_01"
                            ),
                            "temperature": float(temperature),
                            "latitude": reading.get("latitude"),
                            "longitude": reading.get("longitude"),
                            "timestamp": timestamp,
                            "received_at": datetime.now(timezone.utc),
                            "sensor_status": reading.get(
                                "sensor_status", "connected"
                            ),
                            "temperature_status": temperature_status,
                            "source": reading.get("source", "Firebase ESP32"),
                        }

                        result = await collection.update_one(
                            {"firebase_id": firebase_id},
                            {"$setOnInsert": document},
                            upsert=True,
                        )

                        if result.upserted_id:
                            logger.info(
                                "New ESP32 reading saved: %s°C",
                                temperature,
                            )

            except asyncio.CancelledError:
                raise
            except Exception:
                logger.exception("Firebase synchronization error")

            await asyncio.sleep(settings.FIREBASE_POLL_SECONDS)
