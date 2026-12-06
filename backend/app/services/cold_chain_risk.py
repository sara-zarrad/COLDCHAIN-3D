
from datetime import datetime, timedelta, timezone

from app.core.config import settings
from app.core.database import get_database


WINDOW_MINUTES = 5
SENSOR_STALE_SECONDS = 15
MAX_READING_GAP_SECONDS = 45

CONTROL_ID = "temperature_mode"


def to_utc(value):
    if value is None:
        return None

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def is_out_of_range(temperature):
    return (
        temperature < settings.TEMP_MIN
        or temperature > settings.TEMP_MAX
    )


def calculate_trend(readings):
    if len(readings) < 2:
        return 0.0

    first = readings[0]
    last = readings[-1]

    elapsed_minutes = (
        last["received_at"] - first["received_at"]
    ).total_seconds() / 60

    if elapsed_minutes <= 0:
        return 0.0

    return round(
        (last["temperature"] - first["temperature"])
        / elapsed_minutes,
        3,
    )


def calculate_breach_duration(readings):
    """
    Calculate the duration of the latest consecutive
    temperature breach using actual MongoDB timestamps.

    Readings must be sorted oldest to newest.
    """

    if not readings:
        return 0

    latest = readings[-1]

    if not is_out_of_range(latest["temperature"]):
        return 0

    consecutive = [latest]

    for reading in reversed(readings[:-1]):
        newest_in_sequence = consecutive[-1]

        gap = (
            newest_in_sequence["received_at"]
            - reading["received_at"]
        ).total_seconds()

        if gap <= 0 or gap > MAX_READING_GAP_SECONDS:
            break

        if not is_out_of_range(reading["temperature"]):
            break

        consecutive.append(reading)

    newest_time = max(
        reading["received_at"] for reading in consecutive
    )

    oldest_time = min(
        reading["received_at"] for reading in consecutive
    )

    duration = (newest_time - oldest_time).total_seconds()

    return max(0, round(duration))


def get_recommendation(level, temperature):
    if level == "CRITICAL":
        return (
            "Immediate intervention required. "
            "Check the refrigeration system and protect the cargo."
        )

    if level == "HIGH":
        return (
            "Investigate the temperature excursion and "
            "check the refrigeration equipment."
        )

    if level == "MEDIUM":
        return (
            "Monitor the temperature closely and "
            "inspect the cooling system."
        )

    return "Temperature conditions are currently stable."


async def predict_cold_chain_risk():
    db = get_database()
    collection = db["sensor_readings"]

    now = datetime.now(timezone.utc)
    window_start = now - timedelta(minutes=WINDOW_MINUTES)

    # Get the currently selected temperature source.
    control = await db["sensor_control"].find_one(
        {"_id": CONTROL_ID}
    )

    mode = (
        control.get("mode", "ESP32")
        if control
        else "ESP32"
    )

    # Filter readings according to the selected mode.
    active_query = (
        {"source": "MANUAL"}
        if mode == "MANUAL"
        else {"source": {"$ne": "MANUAL"}}
    )

    # Get the latest reading from the selected source.
    latest = await collection.find_one(
        active_query,
        sort=[("received_at", -1)],
    )

    if latest is None:
        return {
            "success": True,
            "status": "NO_DATA",
            "mode": mode,
            "risk_level": "UNKNOWN",
            "risk_score": None,
            "message": "No sensor readings are available.",
        }

    latest_time = to_utc(
        latest.get("received_at") or latest.get("timestamp")
    )

    if latest_time is None:
        return {
            "success": True,
            "status": "NO_DATA",
            "mode": mode,
            "risk_level": "UNKNOWN",
            "risk_score": None,
            "message": "The latest sensor reading has no valid timestamp.",
        }

    sensor_age = max(
        0,
        (now - latest_time).total_seconds()
    )

    latest_temperature = float(latest["temperature"])

    # Check if the selected source is still providing fresh data.
    if sensor_age > SENSOR_STALE_SECONDS:
        return {
            "success": True,
            "status": "OFFLINE",
            "mode": mode,
            "risk_level": "UNKNOWN",
            "risk_score": None,
            "latest_temperature": latest_temperature,
            "sensor_age_seconds": round(sensor_age, 1),
            "message": "The selected temperature source has no fresh readings.",
        }

    # Retrieve readings from the selected source only.
    cursor = (
        collection.find({
            **active_query,
            "received_at": {"$gte": window_start},
        })
        .sort("received_at", 1)
    )

    documents = await cursor.to_list(length=1000)

    readings = []

    for document in documents:
        temperature = document.get("temperature")

        reading_time = to_utc(
            document.get("received_at") or document.get("timestamp")
        )

        if temperature is None or reading_time is None:
            continue

        readings.append({
            "temperature": float(temperature),
            "received_at": reading_time,
        })

    readings.sort(
        key=lambda reading: reading["received_at"]
    )

    if not readings:
        readings = [{
            "temperature": latest_temperature,
            "received_at": latest_time,
        }]

    # Check current temperature.
    current_breach = is_out_of_range(latest_temperature)

    deviation = 0.0

    if latest_temperature < settings.TEMP_MIN:
        deviation = settings.TEMP_MIN - latest_temperature

    elif latest_temperature > settings.TEMP_MAX:
        deviation = latest_temperature - settings.TEMP_MAX

    # Component 1: Temperature severity (maximum 45).
    severity_score = min(
        45,
        (deviation / 6) * 45,
    )

    # Component 2: Continuous breach duration (maximum 30).
    breach_duration = calculate_breach_duration(readings)

    duration_score = min(
        30,
        (breach_duration / 300) * 30,
    )

    # Component 3: Abnormal readings percentage (maximum 15).
    breach_readings = sum(
        1
        for reading in readings
        if is_out_of_range(reading["temperature"])
    )

    breach_percentage = (
        breach_readings / len(readings)
    ) * 100

    ratio_score = (
        (breach_percentage / 100) * 15
        if len(readings) >= 3
        else 0
    )

    # Component 4: Worsening temperature trend (maximum 10).
    trend = calculate_trend(readings)

    worsening = (
        (
            latest_temperature < settings.TEMP_MIN
            and trend < -0.05
        )
        or
        (
            latest_temperature > settings.TEMP_MAX
            and trend > 0.05
        )
    )

    trend_score = 10 if worsening else 0

    # Calculate total risk score.
    risk_score = round(min(
        100,
        severity_score
        + duration_score
        + ratio_score
        + trend_score,
    ))

    # Determine risk level.
    if risk_score >= 70:
        risk_level = "CRITICAL"
    elif risk_score >= 40:
        risk_level = "HIGH"
    elif risk_score >= 20:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    # Generate risk explanations.
    reasons = []

    if current_breach:
        if latest_temperature < settings.TEMP_MIN:
            reasons.append(
                "Temperature is below the safe range."
            )
        else:
            reasons.append(
                "Temperature is above the safe range."
            )

    if breach_duration > 0:
        reasons.append(
            f"Continuous temperature breach: {breach_duration} seconds."
        )

    if breach_percentage > 0:
        reasons.append(
            f"{breach_percentage:.1f}% of recent readings are outside the safe range."
        )

    if worsening:
        reasons.append(
            "Temperature is moving further away from the safe range."
        )

    if not reasons:
        reasons.append(
            "Temperature is currently within the safe range."
        )

    # Return final risk prediction.
    return {
        "success": True,
        "status": "ONLINE",
        "mode": mode,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "latest_temperature": latest_temperature,
        "safe_range": {
            "minimum": settings.TEMP_MIN,
            "maximum": settings.TEMP_MAX,
        },
        "sensor_age_seconds": round(sensor_age, 1),
        "window_minutes": WINDOW_MINUTES,
        "reading_count": len(readings),
        "breach_duration_seconds": breach_duration,
        "breach_percentage": round(breach_percentage, 1),
        "temperature_trend_c_per_minute": trend,
        "reasons": reasons,
        "recommendation": get_recommendation(
            risk_level,
            latest_temperature,
        ),
    }
