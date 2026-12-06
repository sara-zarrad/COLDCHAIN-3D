
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "COLDCHAIN-3D"
    API_VERSION: str = "1.0.0"
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000

    TEMP_MIN: float = 2.0
    TEMP_MAX: float = 8.0

    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DATABASE: str = "coldchain3d"

    FIREBASE_DATABASE_URL: str = (
        "https://chaine-du-froid-default-rtdb.europe-west1.firebasedatabase.app"
    )
    FIREBASE_READ_PATH: str = "/transport/readings"
    FIREBASE_POLL_SECONDS: float = 2.0

    GPS_SIMULATION: bool = False
    SENSOR_API_KEY: str = "change-this-key"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
