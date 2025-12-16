"""
Seed script to populate the library_items collection with pre-made clothing.

NOTE: This script is optional. The recommended approach is for users to upload
their own clothing items via the /clothing/upload endpoint, which will:
1. Store the actual thumbnail images users upload
2. Store the GLB model files
3. Use real thumbnails instead of placeholder colors

If you want to create library items, ensure the following files exist:
- backend/uploads/library/models/{id}.glb
- backend/uploads/library/thumbnails/{id}.png

Otherwise, leave this script unused and let users build their wardrobe.
"""
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import os
from pathlib import Path
from dotenv import load_dotenv
from datetime import datetime, timezone
import uuid

# Load environment
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# IMPORTANT: Library items should have actual image/model files
# Users should upload their own items via the /clothing/upload endpoint
# which automatically handles thumbnail storage and generation
LIBRARY_ITEMS = [
    # OPTIONAL: Add pre-made library items only if you have actual files for them
    # Example format:
    # {
    #     "id": "lib-male-basic-001",
    #     "name": "Male Basic Upper",
    #     "category": "upper",
    #     "gender": "male",
    #     "style": "Casual",
    #     "occasion": "Casual Outing",
    #     "color": "Blue",
    #     "brand": "Library Collection",
    #     "description": "Basic male upper clothing item"
    # }
]

async def seed_library():
    """
    Populate library_items collection with actual GLB files and thumbnails.
    
    This function is OPTIONAL. The recommended workflow:
    1. Users upload clothing items via the app's upload interface
    2. Thumbnails are automatically saved from user-provided images
    3. No need for pre-seeded library items
    
    Only use this if you have actual GLB/PNG files in:
    - uploads/library/models/
    - uploads/library/thumbnails/
    """
    print("🌱 Starting library seed...")
    
    if not LIBRARY_ITEMS:
        print("   ⚠️  LIBRARY_ITEMS is empty")
        print("   📝 Recommendation: Users should upload their own items via /clothing/upload")
        print("   This automatically captures real thumbnails from user uploads")
        client.close()
        return
    
    # Clear existing library items
    result = await db.library_items.delete_many({})
    print(f"   Cleared {result.deleted_count} existing library items")
    
    # Insert new items with actual file references
    inserted_count = 0
    for item_template in LIBRARY_ITEMS:
        # Verify that actual files exist before inserting
        model_file = ROOT_DIR / "uploads" / "library" / "models" / f"{item_template['id']}.glb"
        thumbnail_file = ROOT_DIR / "uploads" / "library" / "thumbnails" / f"{item_template['id']}.png"
        
        if not model_file.exists() or not thumbnail_file.exists():
            print(f"   ⚠️  Skipping {item_template['id']} - missing model or thumbnail file")
            continue
        
        item = {
            "id": item_template["id"],
            "name": item_template["name"],
            "category": item_template["category"],
            "gender": item_template["gender"],
            "style": item_template["style"],
            "occasion": item_template["occasion"],
            "color": item_template["color"],
            "brand": item_template["brand"],
            "description": item_template.get("description", ""),
            # Only reference files that actually exist
            "thumbnailUrl": f"/api/uploads/library/thumbnails/{item_template['id']}.png",
            "modelUrl": f"/api/uploads/library/models/{item_template['id']}.glb",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        
        await db.library_items.insert_one(item)
        inserted_count += 1
    
    print(f"✅ Seeded {inserted_count} library items")
    if inserted_count > 0:
        print(f"   - Male items: {sum(1 for i in LIBRARY_ITEMS if i.get('gender') == 'male')}")
        print(f"   - Female items: {sum(1 for i in LIBRARY_ITEMS if i.get('gender') == 'female')}")
        print(f"   - Upper items: {sum(1 for i in LIBRARY_ITEMS if i['category'] == 'upper')}")
        print(f"   - Lower items: {sum(1 for i in LIBRARY_ITEMS if i['category'] == 'lower')}")
    else:
        print("   💡 Tip: Use the app's /clothing/upload endpoint instead!")
        print("      This captures real user thumbnails and models automatically")

async def main():
    try:
        await seed_library()
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(main())
