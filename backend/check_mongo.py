import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ.get('MONGO_URL')
db_name = os.environ.get('DB_NAME')

if not mongo_url:
    print('MONGO_URL not set in .env')
    raise SystemExit(2)

print(f'Attempting to connect to MongoDB at: {mongo_url}')

try:
    import asyncio
    from motor.motor_asyncio import AsyncIOMotorClient

    async def main():
        client = AsyncIOMotorClient(mongo_url, serverSelectionTimeoutMS=5000)
        try:
            info = await client.server_info()
            print('Connected to MongoDB. Server info:')
            print(info.get('version'))
        except Exception as e:
            print('Failed to connect / server_info error:', str(e))
            # Try ping
            try:
                await client.admin.command('ping')
                print('Ping succeeded')
            except Exception as e2:
                print('Ping failed:', str(e2))
                raise
        # also try list databases or collections if DB name present
        if db_name:
            try:
                db = client[db_name]
                col_names = await db.list_collection_names()
                print(f"Connected to DB '{db_name}'. Collections: {col_names}")
            except Exception as e:
                print(f"Could not list collections for DB '{db_name}':", str(e))

    asyncio.run(main())
except Exception as exc:
    print('Exception while running MongoDB check:', exc)
    raise
