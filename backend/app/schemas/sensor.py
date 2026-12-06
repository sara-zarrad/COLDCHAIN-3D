
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, Field


class SensorReading(BaseModel):
    device_id: str = Field(
        default="ESP32_COLDCHAIN_01",
        description="ESP32 device identifier"
    )

    temperature: float = Field(
        ...,
        ge=-55,
        le=125,
        description="Temperature measured by DS18B20 in Celsius"
    )

    latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    sensor_status: str = Field(default="connected")

    class Config:
        json_schema_extra = {
            "example": {
                "device_id": "ESP32_COLDCHAIN_01",
                "temperature": 4.5,
                "latitude": 36.8065,
                "longitude": 10.1815,
                "sensor_status": "connected"
            }
        }
