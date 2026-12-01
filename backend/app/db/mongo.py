import certifi
from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from app.core.config import settings


class MongoManager:
    client: AsyncMongoClient | None = None
    db: AsyncDatabase | None = None


mongo = MongoManager()


async def connect_to_mongo() -> None:
    """Connect the shared AsyncMongoClient, ping Atlas, and ensure indexes."""
    mongo.client = AsyncMongoClient(
        settings.MONGODB_URI,
        tlsCAFile=certifi.where(),
    )
    mongo.db = mongo.client[settings.MONGODB_DB_NAME]
    await mongo.client.admin.command("ping")

    await mongo.db.users.create_index("email", unique=True)
    await mongo.db.tasks.create_index([("owner_id", 1), ("created_at", -1)])
    await mongo.db.notes.create_index([("owner_id", 1), ("updated_at", -1)])
    await mongo.db.events.create_index([("owner_id", 1), ("starts_at", 1)])
    await mongo.db.categories.create_index([("owner_id", 1), ("name", 1)])
    await mongo.db.preferences.create_index("owner_id", unique=True)
    await mongo.db.conversations.create_index([("owner_id", 1), ("created_at", -1)])
    await mongo.db.documents.create_index([("owner_id", 1), ("created_at", -1)])


async def close_mongo_connection() -> None:
    """Close the shared AsyncMongoClient on application shutdown."""
    if mongo.client is not None:
        await mongo.client.close()
        mongo.client = None
        mongo.db = None


def get_db() -> AsyncDatabase:
    """Return the active AsyncDatabase handle."""
    if mongo.db is None:
        raise RuntimeError("Database connection is not initialized.")
    return mongo.db
