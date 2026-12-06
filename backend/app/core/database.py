
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

client = None
database = None


async def connect_to_mongodb():
    global client, database

    try:
        client = AsyncIOMotorClient(settings.MONGODB_URL)

        await client.admin.command("ping")

        database = client[settings.MONGODB_DATABASE]

        print("MongoDB connected successfully!")
        print(f"Database: {settings.MONGODB_DATABASE}")

    except Exception as error:
        print(f"MongoDB connection failed: {error}")
        raise


async def close_mongodb_connection():
    global client, database

    if client:
        client.close()
        client = None
        database = None
        print("MongoDB connection closed.")


def get_database():
    if database is None:
        raise RuntimeError("MongoDB is not connected.")

    return database
