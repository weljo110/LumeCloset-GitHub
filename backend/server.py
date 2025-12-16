from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form, status, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
from jose import JWTError, jwt
import aiofiles
from PIL import Image
import io
import json
import asyncio
from collections import defaultdict

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
# Read from .env: prefer explicit names and fall back to sensible defaults
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'LumeCloset_db')]

# In-memory websocket connections per user_id
from collections import defaultdict as _defaultdict
user_websockets = _defaultdict(set)

async def notify_user(user_id: str, payload: dict):
    """Send a JSON payload to all connected websocket clients for a user."""
    conns = list(user_websockets.get(user_id, []))
    if not conns:
        return
    for ws in conns:
        try:
            await ws.send_json(payload)
        except Exception:
            # Remove closed/errored websockets
            try:
                user_websockets[user_id].remove(ws)
            except Exception:
                pass

# ============ REPETITION DETECTION HELPERS ============

def count_wears_in_period(wear_history: list, outfit_id: str, days_back: int) -> int:
    """Count how many times an outfit was worn in the last N days."""
    now = datetime.now(timezone.utc)
    period_start = now - timedelta(days=days_back)
    count = 0
    
    for log in wear_history:
        if log.get("outfit_id") != outfit_id:
            continue
        
        worn_date = log.get("worn_date")
        if not worn_date:
            continue
        
        # Parse worn_date (could be string or datetime)
        if isinstance(worn_date, str):
            worn_dt = datetime.fromisoformat(worn_date)
        else:
            worn_dt = worn_date
        
        # Ensure timezone aware
        if worn_dt.tzinfo is None:
            worn_dt = worn_dt.replace(tzinfo=timezone.utc)
        
        if worn_dt >= period_start:
            count += 1
    
    return count

def count_total_wears(wear_history: list, outfit_id: str) -> int:
    """Count total times an outfit has been worn."""
    return sum(1 for log in wear_history if log.get("outfit_id") == outfit_id and log.get("worn_date"))

# Security
security = HTTPBearer()
SECRET_KEY = os.environ['SECRET_KEY']
ALGORITHM = os.environ['ALGORITHM']
ACCESS_TOKEN_EXPIRE_DAYS = int(os.environ.get('ACCESS_TOKEN_EXPIRE_DAYS', 30))
WEAR_THRESHOLD_DAY = int(os.environ.get('WEAR_THRESHOLD_DAY', 2))
WEAR_THRESHOLD_WEEK = int(os.environ.get('WEAR_THRESHOLD_WEEK', 4))
WEAR_THRESHOLD_TOTAL = int(os.environ.get('WEAR_THRESHOLD_TOTAL', 5))

# Create uploads directory
UPLOADS_DIR = ROOT_DIR / "uploads"
MODELS_DIR = UPLOADS_DIR / "models"
THUMBNAILS_DIR = UPLOADS_DIR / "thumbnails"
MODELS_DIR.mkdir(parents=True, exist_ok=True)
THUMBNAILS_DIR.mkdir(parents=True, exist_ok=True)

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============ MODELS ============

class NotificationSettings(BaseModel):
    repetition_weekly: int = 3
    repetition_monthly: int = 4
    underutilized_days: int = 15
    enable_recommendations: bool = True

class UserPreferences(BaseModel):
    sex: str = "male"
    modelPath: str = "/models/Male_Base_Model.glb"
    lastUpdated: Optional[datetime] = None
    notifications: NotificationSettings = Field(default_factory=NotificationSettings)
    # Style preferences for recommendations
    preferred_styles: List[str] = Field(default_factory=list)  # e.g., ["Casual", "Sporty"]
    preferred_occasions: List[str] = Field(default_factory=list)  # e.g., ["Work", "Gym"]
    favorite_colors: List[str] = Field(default_factory=list)  # e.g., ["Blue", "Black"]

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    full_name: str
    email: EmailStr
    password_hash: str
    preferences: UserPreferences = Field(default_factory=UserPreferences)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_login: Optional[datetime] = None

class UserRegister(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    sex: str
    preferred_styles: Optional[List[str]] = Field(default_factory=list)
    preferred_occasions: Optional[List[str]] = Field(default_factory=list)
    favorite_colors: Optional[List[str]] = Field(default_factory=list)

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False

class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class ClothingItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    category: str  # upper or lower
    style: Optional[str] = None
    occasion: Optional[str] = None
    color: Optional[str] = None
    brand: Optional[str] = None
    season: Optional[str] = None
    custom_tags: List[str] = Field(default_factory=list)
    thumbnailUrl: str
    modelUrl: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClothingItemUpdate(BaseModel):
    name: Optional[str] = None
    style: Optional[str] = None
    occasion: Optional[str] = None
    color: Optional[str] = None
    brand: Optional[str] = None
    season: Optional[str] = None
    custom_tags: Optional[List[str]] = None

class LibraryItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str  # upper or lower
    gender: str  # male or female
    style: Optional[str] = None
    occasion: Optional[str] = None
    color: Optional[str] = None
    brand: str = "Library Collection"
    description: Optional[str] = None
    thumbnailUrl: str
    modelUrl: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Outfit(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    occasion: Optional[str] = None
    upper_item_id: Optional[str] = None
    lower_item_id: Optional[str] = None
    thumbnail: Optional[str] = None
    tags: List[str] = Field(default_factory=list)  # genre/event tags
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class OutfitCreate(BaseModel):
    name: str
    occasion: Optional[str] = None
    upper_item_id: Optional[str] = None
    lower_item_id: Optional[str] = None
    thumbnail: Optional[str] = None
    tags: Optional[List[str]] = Field(default_factory=list)

class OutfitUpdate(BaseModel):
    name: Optional[str] = None
    occasion: Optional[str] = None

class WearHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    outfit_id: str
    worn_date: Optional[datetime] = None
    scheduled_date: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WearHistoryCreate(BaseModel):
    outfit_id: str
    worn_date: Optional[datetime] = None
    scheduled_date: Optional[datetime] = None
    notes: Optional[str] = None

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    type: str  # repetition | underutilized | recommendation | scheduled | daily_recommendation
    message: str
    related_item_id: Optional[str] = None  # outfit_id or item_id
    outfit_id: Optional[str] = None  # For interactive navigation
    action_url: Optional[str] = None  # Navigate to composer
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class NotificationPreferences(BaseModel):
    repetition_threshold_weekly: int = 2
    repetition_threshold_monthly: int = 3
    underutilized_days: int = 15

# ============ AUTH HELPERS ============

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password using bcrypt"""
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def get_password_hash(password: str) -> str:
    """Hash password using bcrypt"""
    # Bcrypt has a 72-byte limit, truncate if needed
    password_bytes = password.encode('utf-8')[:72]
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password_bytes, salt)
    return hashed.decode('utf-8')

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

# ============ AUTH ROUTES ============

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Set mannequin based on sex
    model_path = "/models/Male_Base_Model.glb" if user_data.sex == "male" else "/models/Female_Base_Model.glb"
    
    # Create user
    user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
        preferences=UserPreferences(
            sex=user_data.sex,
            modelPath=model_path,
            lastUpdated=datetime.now(timezone.utc),
            preferred_styles=user_data.preferred_styles or [],
            preferred_occasions=user_data.preferred_occasions or [],
            favorite_colors=user_data.favorite_colors or []
        )
    )
    
    # Save to database
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    user_dict['preferences']['lastUpdated'] = user_dict['preferences']['lastUpdated'].isoformat()
    await db.users.insert_one(user_dict)
    
    # Create token
    access_token = create_access_token(data={"sub": user.id})
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user={
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "preferences": user.preferences.model_dump()
        }
    )

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Update last login timestamp
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"last_login": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Create token with extended expiration if remember_me
    expires = timedelta(days=30) if credentials.remember_me else None
    access_token = create_access_token(data={"sub": user["id"]}, expires_delta=expires)
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user={
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "preferences": user.get("preferences", {}),
            "created_at": user.get("created_at"),
            "last_login": datetime.now(timezone.utc).isoformat()
        }
    )

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "full_name": current_user["full_name"],
        "email": current_user["email"],
        "preferences": current_user.get("preferences", {})
    }

@api_router.put("/auth/profile")
async def update_profile(updates: dict, current_user: dict = Depends(get_current_user)):
    update_data = {}
    
    if "full_name" in updates:
        update_data["full_name"] = updates["full_name"]
    
    if "password" in updates and "old_password" in updates:
        if not verify_password(updates["old_password"], current_user["password_hash"]):
            raise HTTPException(status_code=400, detail="Invalid old password")
        update_data["password_hash"] = get_password_hash(updates["password"])
    
    if "sex" in updates:
        model_path = "/models/Male_Base_Model.glb" if updates["sex"] == "male" else "/models/Female_Base_Model.glb"
        update_data["preferences.sex"] = updates["sex"]
        update_data["preferences.modelPath"] = model_path
        update_data["preferences.lastUpdated"] = datetime.now(timezone.utc).isoformat()
    
    # Notification preferences
    if "notification_settings" in updates:
        settings = updates["notification_settings"]
        if "repetition_weekly" in settings:
            update_data["preferences.notifications.repetition_weekly"] = int(settings["repetition_weekly"])
        if "repetition_monthly" in settings:
            update_data["preferences.notifications.repetition_monthly"] = int(settings["repetition_monthly"])
        if "underutilized_days" in settings:
            update_data["preferences.notifications.underutilized_days"] = int(settings["underutilized_days"])
        if "enable_recommendations" in settings:
            update_data["preferences.notifications.enable_recommendations"] = bool(settings["enable_recommendations"])
    
    # Track update timestamp
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    if update_data:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    return {"message": "Profile updated successfully", "user": updated_user}

# ============ CLOTHING ROUTES ============

@api_router.post("/clothing/upload")
async def upload_clothing(
    file: UploadFile = File(...),
    thumbnail: Optional[UploadFile] = File(None),
    name: str = Form(...),
    category: str = Form(...),
    style: Optional[str] = Form(None),
    occasion: Optional[str] = Form(None),
    color: Optional[str] = Form(None),
    brand: Optional[str] = Form(None),
    season: Optional[str] = Form(None),
    custom_tags: Optional[str] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    # Validate category
    if category not in ["upper", "lower"]:
        raise HTTPException(status_code=400, detail="Category must be 'upper' or 'lower'")
    
    # Save GLB/GLTF file
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in [".glb", ".gltf"]:
        raise HTTPException(status_code=400, detail="File must be .glb or .gltf format")
    
    # Check file size (max 100MB)
    content = await file.read()
    if len(content) > 100 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be less than 100MB")
    
    item_id = str(uuid.uuid4())
    model_filename = f"{item_id}{file_ext}"
    model_path = MODELS_DIR / model_filename
    
    # Save model file
    async with aiofiles.open(model_path, 'wb') as out_file:
        await out_file.write(content)
    
    # Handle thumbnail - either upload or auto-generate
    thumbnail_filename = f"{item_id}.png"
    thumbnail_path = THUMBNAILS_DIR / thumbnail_filename
    
    if thumbnail and thumbnail.filename:
        # Use uploaded thumbnail
        allowed_image_types = ['.png', '.jpg', '.jpeg', '.webp']
        thumb_ext = Path(thumbnail.filename).suffix.lower()
        if thumb_ext not in allowed_image_types:
            raise HTTPException(status_code=400, detail="Thumbnail must be PNG, JPG, JPEG, or WEBP")
        
        # Save uploaded thumbnail
        thumbnail_filename = f"{item_id}{thumb_ext}"
        thumbnail_path = THUMBNAILS_DIR / thumbnail_filename
        thumb_content = await thumbnail.read()
        async with aiofiles.open(thumbnail_path, 'wb') as out_file:
            await out_file.write(thumb_content)
    else:
        # Auto-generate thumbnail with category-specific colors
        if category == "upper":
            img = Image.new('RGB', (300, 400), color=(147, 51, 234))  # Purple
        else:
            img = Image.new('RGB', (300, 400), color=(59, 130, 246))  # Blue
        img.save(thumbnail_path, quality=85)
    
    # Parse custom tags
    tags = []
    if custom_tags:
        tags = [tag.strip() for tag in custom_tags.split(",") if tag.strip()]
    
    # Create clothing item
    item = ClothingItem(
        id=item_id,
        user_id=current_user["id"],
        name=name,
        category=category,
        style=style,
        occasion=occasion,
        color=color,
        brand=brand,
        season=season,
        custom_tags=tags,
        thumbnailUrl=f"/api/uploads/thumbnails/{thumbnail_filename}",
        modelUrl=f"/api/uploads/models/{model_filename}"
    )
    
    # Save to database
    item_dict = item.model_dump()
    item_dict['created_at'] = item_dict['created_at'].isoformat()
    item_dict['updated_at'] = item_dict['updated_at'].isoformat()
    
    # Insert and remove MongoDB's _id before returning
    result = await db.clothing_items.insert_one(item_dict.copy())
    
    return item_dict

@api_router.get("/clothing", response_model=List[ClothingItem])
async def get_clothing_items(current_user: dict = Depends(get_current_user)):
    items = await db.clothing_items.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    for item in items:
        if isinstance(item['created_at'], str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
        if isinstance(item['updated_at'], str):
            item['updated_at'] = datetime.fromisoformat(item['updated_at'])
    
    return items

@api_router.put("/clothing/{item_id}")
async def update_clothing_item(
    item_id: str,
    updates: ClothingItemUpdate,
    current_user: dict = Depends(get_current_user)
):
    # Check ownership
    item = await db.clothing_items.find_one({"id": item_id, "user_id": current_user["id"]})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_data = updates.model_dump(exclude_unset=True)
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.clothing_items.update_one({"id": item_id}, {"$set": update_data})
    
    updated_item = await db.clothing_items.find_one({"id": item_id}, {"_id": 0})
    return {"message": "Item updated successfully", "item": updated_item}

@api_router.delete("/clothing/{item_id}")
async def delete_clothing_item(item_id: str, current_user: dict = Depends(get_current_user)):
    # Check ownership
    item = await db.clothing_items.find_one({"id": item_id, "user_id": current_user["id"]})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Check if item is used in any outfits
    outfits = await db.outfits.find_one({
        "user_id": current_user["id"],
        "$or": [{"upper_item_id": item_id}, {"lower_item_id": item_id}]
    })
    
    if outfits:
        raise HTTPException(status_code=400, detail="Cannot delete item that is used in saved outfits")
    
    # Delete files
    model_file = ROOT_DIR / item["modelUrl"].replace("/api/uploads/", "uploads/")
    thumbnail_file = ROOT_DIR / item["thumbnailUrl"].replace("/api/uploads/", "uploads/")
    
    if model_file.exists():
        model_file.unlink()
    if thumbnail_file.exists():
        thumbnail_file.unlink()
    
    await db.clothing_items.delete_one({"id": item_id})
    
    return {"message": "Item deleted successfully"}

# ============ LIBRARY ROUTES ============

@api_router.get("/library/items")
async def get_library_items(
    gender: Optional[str] = None,
    category: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """
    Get library items filtered by gender and category.
    Library items are pre-made clothing models available to all users.
    If no gender filter is specified, returns items for both genders.
    """
    query = {}
    
    # Only filter by gender if explicitly provided
    if gender and gender in ["male", "female"]:
        query["gender"] = gender
    
    if category and category in ["upper", "lower"]:
        query["category"] = category
    
    items = await db.library_items.find(query, {"_id": 0}).to_list(100)
    
    for item in items:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
    
    return items

@api_router.post("/library/add-to-closet/{library_item_id}")
async def add_library_item_to_closet(
    library_item_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Copy a library item to the user's personal closet.
    This creates a new clothing item owned by the user.
    """
    # Get library item
    library_item = await db.library_items.find_one({"id": library_item_id}, {"_id": 0})
    if not library_item:
        raise HTTPException(status_code=404, detail="Library item not found")
    
    # Check if user already has this item
    existing = await db.clothing_items.find_one({
        "user_id": current_user["id"],
        "name": library_item["name"],
        "modelUrl": library_item["modelUrl"]
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="You already have this item in your closet")
    
    # Create new clothing item for user
    new_item = ClothingItem(
        user_id=current_user["id"],
        name=library_item["name"],
        category=library_item["category"],
        style=library_item.get("style"),
        occasion=library_item.get("occasion"),
        color=library_item.get("color"),
        brand=library_item.get("brand", "Library Collection"),
        thumbnailUrl=library_item["thumbnailUrl"],
        modelUrl=library_item["modelUrl"]
    )
    
    item_dict = new_item.model_dump()
    item_dict['created_at'] = item_dict['created_at'].isoformat()
    item_dict['updated_at'] = item_dict['updated_at'].isoformat()
    
    # Insert and remove _id before returning
    await db.clothing_items.insert_one(item_dict.copy())
    
    # Remove _id field if present
    item_dict.pop('_id', None)
    
    return {
        "message": "Item added to your closet successfully",
        "item": item_dict
    }

@api_router.post("/library/upload")
async def upload_to_library(
    name: str = Form(...),
    category: str = Form(...),
    gender: str = Form(...),
    style: str = Form(None),
    occasion: str = Form(None),
    color: str = Form(None),
    brand: str = Form("Library Collection"),
    description: str = Form(None),
    glb_file: UploadFile = File(...),
    thumbnail: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Upload a new item to the library.
    Requires both GLB model file and thumbnail image.
    Available to all authenticated users.
    """
    # Validate category
    if category not in ["upper", "lower"]:
        raise HTTPException(status_code=400, detail="Category must be 'upper' or 'lower'")
    
    # Validate gender
    if gender not in ["male", "female"]:
        raise HTTPException(status_code=400, detail="Gender must be 'male' or 'female'")
    
    # Validate file types
    if not glb_file.filename.endswith(('.glb', '.gltf')):
        raise HTTPException(status_code=400, detail="Model file must be GLB or GLTF format")
    
    allowed_image_types = ['.png', '.jpg', '.jpeg', '.webp']
    if not any(thumbnail.filename.endswith(ext) for ext in allowed_image_types):
        raise HTTPException(status_code=400, detail="Thumbnail must be PNG, JPG, JPEG, or WEBP")
    
    # Generate unique ID for the library item
    item_id = str(uuid.uuid4())
    
    # Create library directories if they don't exist
    library_models_dir = UPLOADS_DIR / "library" / "models"
    library_thumbnails_dir = UPLOADS_DIR / "library" / "thumbnails"
    library_models_dir.mkdir(parents=True, exist_ok=True)
    library_thumbnails_dir.mkdir(parents=True, exist_ok=True)
    
    # Save GLB file
    model_ext = Path(glb_file.filename).suffix
    model_filename = f"{item_id}{model_ext}"
    model_path = library_models_dir / model_filename
    
    with open(model_path, "wb") as f:
        content = await glb_file.read()
        f.write(content)
    
    # Save thumbnail
    thumb_ext = Path(thumbnail.filename).suffix
    thumb_filename = f"{item_id}{thumb_ext}"
    thumb_path = library_thumbnails_dir / thumb_filename
    
    with open(thumb_path, "wb") as f:
        content = await thumbnail.read()
        f.write(content)
    
    # Create library item
    library_item = {
        "id": item_id,
        "name": name,
        "category": category,
        "gender": gender,
        "style": style,
        "occasion": occasion,
        "color": color,
        "brand": brand,
        "description": description,
        "thumbnailUrl": f"/api/uploads/library/thumbnails/{thumb_filename}",
        "modelUrl": f"/api/uploads/library/models/{model_filename}",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "uploaded_by": current_user["id"]
    }
    
    # Insert into database
    result = await db.library_items.insert_one(library_item.copy())
    
    # Return without MongoDB's _id
    return {
        "message": "Item uploaded to library successfully",
        "item": {k: v for k, v in library_item.items() if k != '_id'}
    }

# ============ OUTFIT ROUTES ============

@api_router.post("/outfits", response_model=Outfit)
async def create_outfit(outfit_data: OutfitCreate, current_user: dict = Depends(get_current_user)):
    outfit = Outfit(
        user_id=current_user["id"],
        name=outfit_data.name,
        occasion=outfit_data.occasion,
        upper_item_id=outfit_data.upper_item_id,
        lower_item_id=outfit_data.lower_item_id,
        thumbnail=outfit_data.thumbnail,
        tags=outfit_data.tags or []
    )
    
    outfit_dict = outfit.model_dump()
    outfit_dict['created_at'] = outfit_dict['created_at'].isoformat()
    await db.outfits.insert_one(outfit_dict)
    
    return outfit

@api_router.get("/outfits", response_model=List[Outfit])
async def get_outfits(current_user: dict = Depends(get_current_user)):
    outfits = await db.outfits.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    for outfit in outfits:
        if isinstance(outfit['created_at'], str):
            outfit['created_at'] = datetime.fromisoformat(outfit['created_at'])
    
    return outfits

@api_router.get("/outfits/{outfit_id}")
async def get_outfit(outfit_id: str, current_user: dict = Depends(get_current_user)):
    outfit = await db.outfits.find_one({"id": outfit_id, "user_id": current_user["id"]}, {"_id": 0})
    if not outfit:
        raise HTTPException(status_code=404, detail="Outfit not found")
    
    # Get clothing items
    upper_item = None
    lower_item = None
    
    if outfit.get("upper_item_id"):
        upper_item = await db.clothing_items.find_one({"id": outfit["upper_item_id"]}, {"_id": 0})
    if outfit.get("lower_item_id"):
        lower_item = await db.clothing_items.find_one({"id": outfit["lower_item_id"]}, {"_id": 0})
    
    return {
        "outfit": outfit,
        "upper_item": upper_item,
        "lower_item": lower_item
    }

@api_router.put("/outfits/{outfit_id}")
async def update_outfit(
    outfit_id: str,
    updates: OutfitUpdate,
    current_user: dict = Depends(get_current_user)
):
    outfit = await db.outfits.find_one({"id": outfit_id, "user_id": current_user["id"]})
    if not outfit:
        raise HTTPException(status_code=404, detail="Outfit not found")
    
    update_data = updates.model_dump(exclude_unset=True)
    await db.outfits.update_one({"id": outfit_id}, {"$set": update_data})
    
    return {"message": "Outfit updated successfully"}

@api_router.delete("/outfits/{outfit_id}")
async def delete_outfit(outfit_id: str, current_user: dict = Depends(get_current_user)):
    outfit = await db.outfits.find_one({"id": outfit_id, "user_id": current_user["id"]})
    if not outfit:
        raise HTTPException(status_code=404, detail="Outfit not found")
    
    await db.outfits.delete_one({"id": outfit_id})
    return {"message": "Outfit deleted successfully"}

# ============ WEAR HISTORY ROUTES ============

@api_router.post("/wear-history", response_model=WearHistory)
async def create_wear_log(log_data: WearHistoryCreate, current_user: dict = Depends(get_current_user)):
    # Check outfit ownership
    outfit = await db.outfits.find_one({"id": log_data.outfit_id, "user_id": current_user["id"]})
    if not outfit:
        raise HTTPException(status_code=404, detail="Outfit not found")
    
    wear_log = WearHistory(
        user_id=current_user["id"],
        outfit_id=log_data.outfit_id,
        worn_date=log_data.worn_date,
        scheduled_date=log_data.scheduled_date,
        notes=log_data.notes
    )
    
    log_dict = wear_log.model_dump()
    log_dict['created_at'] = log_dict['created_at'].isoformat()
    if log_dict.get('worn_date'):
        log_dict['worn_date'] = log_dict['worn_date'].isoformat()
    if log_dict.get('scheduled_date'):
        log_dict['scheduled_date'] = log_dict['scheduled_date'].isoformat()
    
    await db.wear_history.insert_one(log_dict)
    
    # REAL-TIME REPETITION CHECK - ENHANCED WITH MULTIPLE THRESHOLDS
    if log_data.worn_date:
        worn_date = log_data.worn_date if isinstance(log_data.worn_date, datetime) else datetime.fromisoformat(str(log_data.worn_date))
        if worn_date.tzinfo is None:
            worn_date = worn_date.replace(tzinfo=timezone.utc)
        
        today_start = worn_date.replace(hour=0, minute=0, second=0, microsecond=0)
        today_end = today_start + timedelta(days=1)
        
        # Check same-day repetition
        today_logs = await db.wear_history.find({
            "user_id": current_user["id"],
            "outfit_id": log_data.outfit_id,
            "worn_date": {
                "$gte": today_start.isoformat(),
                "$lt": today_end.isoformat()
            }
        }, {"_id": 0}).to_list(100)
        
        # MULTI-LEVEL REPETITION ALERTS
        # Alert at 2x, 3x, and 4+ times in same day
        alert_thresholds = {
            2: ("⚠️ Quick repeat!", "Mixing it up keeps things fresh."),
            3: ("🔄 Heavy repetition!", "Consider a different look."),
            4: ("🚨 Excessive wear!", "That's unusual - remember variety matters!")
        }

        wear_count = len(today_logs)

        # Determine highest threshold met to avoid creating multiple alerts
        met_thresholds = [t for t in sorted(alert_thresholds.keys()) if wear_count >= t]
        if met_thresholds:
            threshold = max(met_thresholds)
            alert_title, alert_msg_suffix = alert_thresholds[threshold]

            # Check if a same-day repetition notification already exists for this outfit
            existing_notif = await db.notifications.find_one({
                "user_id": current_user["id"],
                "type": "repetition",
                "subtype": "same_day",
                "outfit_id": log_data.outfit_id,
                "created_at": {"$gte": today_start.isoformat()}
            })

            if not existing_notif:
                msg = f"{alert_title} You've worn '{outfit['name']}' {wear_count}x today. {alert_msg_suffix}"
                notif = {
                    "id": str(uuid.uuid4()),
                    "user_id": current_user["id"],
                    "type": "repetition",
                    "subtype": "same_day",
                    "message": msg,
                    "outfit_id": outfit["id"],
                    "outfit_name": outfit.get("name", "Outfit"),
                    "action_url": "/composer",
                    "is_read": False,
                    "created_at": datetime.now(timezone.utc).isoformat(),
                    "repetition_count": wear_count,
                    "repetition_type": "same_day",
                    "threshold": threshold
                }
                await db.notifications.insert_one(notif)
                # Notify connected websocket clients for this user
                try:
                    await notify_user(current_user["id"], {"type": "notification", "notification": notif})
                except Exception:
                    pass
        
        # DAY-BEFORE REMINDER - Check if user typically wears this outfit again tomorrow
        # by analyzing if outfit was worn on consecutive days in history
        tomorrow_start = today_end
        tomorrow_end = tomorrow_start + timedelta(days=1)
        
        # Check if this outfit was worn on consecutive days recently (pattern detection)
        consecutive_day_pattern = 0
        history = await db.wear_history.find({
            "user_id": current_user["id"],
            "outfit_id": log_data.outfit_id,
            "worn_date": {"$exists": True}
        }, {"_id": 0}).sort("worn_date", -1).to_list(20)
        
        if len(history) >= 2:
            # Check if outfit was recently worn on consecutive days (habit pattern)
            for i in range(len(history) - 1):
                try:
                    current_wear_date = datetime.fromisoformat(history[i]["worn_date"])
                    next_wear_date = datetime.fromisoformat(history[i + 1]["worn_date"])
                    day_diff = abs((current_wear_date - next_wear_date).days)
                    if day_diff == 1:
                        consecutive_day_pattern += 1
                except:
                    pass
            
            # If outfit has been worn on consecutive days 2+ times, user likely wears it again next day
            if consecutive_day_pattern >= 2:
                # Check for existing day-before reminder
                existing_reminder = await db.notifications.find_one({
                    "user_id": current_user["id"],
                    "type": "repetition",
                    "subtype": "day_before_reminder",
                    "outfit_id": log_data.outfit_id,
                    "created_at": {"$gte": today_start.isoformat()}
                })
                
                if not existing_reminder:
                    notif = {
                        "id": str(uuid.uuid4()),
                        "user_id": current_user["id"],
                        "type": "repetition",
                        "subtype": "day_before_reminder",
                        "message": f"📅 Heads up! You often wear '{outfit['name']}' on consecutive days. You might wear it again tomorrow - prepare alternatives!",
                        "outfit_id": outfit["id"],
                        "outfit_name": outfit.get("name", "Outfit"),
                        "action_url": "/composer",
                        "is_read": False,
                        "created_at": datetime.now(timezone.utc).isoformat(),
                        "scheduled_for": tomorrow_start.isoformat(),
                        "repetition_type": "day_before_reminder"
                    }
                    await db.notifications.insert_one(notif)
                    # Notify connected websocket clients for this user
                    try:
                        await notify_user(current_user["id"], {"type": "notification", "notification": notif})
                    except Exception:
                        pass
    
    return wear_log

@api_router.get("/wear-history", response_model=List[WearHistory])
async def get_wear_history(current_user: dict = Depends(get_current_user)):
    history = await db.wear_history.find({"user_id": current_user["id"]}, {"_id": 0}).sort("worn_date", -1).to_list(1000)
    
    for log in history:
        if isinstance(log.get('created_at'), str):
            log['created_at'] = datetime.fromisoformat(log['created_at'])
        if isinstance(log.get('worn_date'), str):
            log['worn_date'] = datetime.fromisoformat(log['worn_date'])
        if isinstance(log.get('scheduled_date'), str):
            log['scheduled_date'] = datetime.fromisoformat(log['scheduled_date'])
        
        # Enrich with outfit name
        outfit = await db.outfits.find_one({"id": log.get("outfit_id")}, {"name": 1})
        if outfit:
            log['outfit_name'] = outfit.get('name', 'Outfit')
    
    return history

@api_router.put("/wear-history/{log_id}")
async def update_wear_log(
    log_id: str,
    updates: dict,
    current_user: dict = Depends(get_current_user)
):
    log = await db.wear_history.find_one({"id": log_id, "user_id": current_user["id"]})
    if not log:
        raise HTTPException(status_code=404, detail="Wear log not found")
    
    update_data = {}
    if "worn_date" in updates:
        update_data["worn_date"] = updates["worn_date"]
    if "scheduled_date" in updates:
        update_data["scheduled_date"] = updates["scheduled_date"]
    if "notes" in updates:
        update_data["notes"] = updates["notes"]
    
    await db.wear_history.update_one({"id": log_id}, {"$set": update_data})
    
    return {"message": "Wear log updated successfully"}

@api_router.delete("/wear-history/{log_id}")
async def delete_wear_log(log_id: str, current_user: dict = Depends(get_current_user)):
    log = await db.wear_history.find_one({"id": log_id, "user_id": current_user["id"]})
    if not log:
        raise HTTPException(status_code=404, detail="Wear log not found")
    
    await db.wear_history.delete_one({"id": log_id})
    return {"message": "Wear log deleted successfully"}

# ============ NOTIFICATION ROUTES ============

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    for notif in notifications:
        # Normalize fields for frontend consistency
        # Convert created_at to ISO string if stored as datetime
        if isinstance(notif.get('created_at'), str):
            # keep as string
            pass
        elif isinstance(notif.get('created_at'), datetime):
            notif['created_at'] = notif['created_at'].isoformat()

        # Ensure outfit_id is available (some generators use related_item_id)
        if not notif.get('outfit_id') and notif.get('related_item_id'):
            notif['outfit_id'] = notif['related_item_id']

        # Enrich with outfit_name when missing
        if notif.get('outfit_id') and not notif.get('outfit_name'):
            outfit = await db.outfits.find_one({"id": notif['outfit_id']}, {"name": 1})
            if outfit:
                notif['outfit_name'] = outfit.get('name', 'Outfit')

        # Ensure is_read defaults to False
        if 'is_read' not in notif:
            notif['is_read'] = False
    
    return notifications

@api_router.put("/notifications/{notif_id}/read")
async def mark_notification_read(
    notif_id: str,
    current_user: dict = Depends(get_current_user)
):
    await db.notifications.update_one(
        {"id": notif_id, "user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    return {"message": "Notification marked as read"}

@api_router.put("/notifications/mark-all-read")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": current_user["id"], "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read"}

@api_router.post("/notifications/generate")
async def generate_notifications(current_user: dict = Depends(get_current_user)):
    """
    RECOMMENDATION ALGORITHM DOCUMENTATION
    =====================================
    
    This endpoint generates smart, rule-based outfit recommendations and notifications.
    NO AI or machine learning - 100% deterministic local logic.
    
    Algorithm Overview:
    -------------------
    1. REPETITION DETECTION: Identifies over-worn outfits
    2. UNDERUTILIZATION DETECTION: Finds neglected items
    3. SMART RECOMMENDATIONS: Suggests diverse outfit combinations
    
    Data Sources (All Local):
    -------------------------
    - User's wear history (MongoDB: wear_history collection)
    - User's outfits (MongoDB: outfits collection)
    - User's clothing items (MongoDB: clothing_items collection)
    - User preferences (MongoDB: users.preferences.notifications)
    
    Configurable Thresholds:
    ------------------------
    - repetition_weekly: Default 2 (Alert if outfit worn 2+ times in 7 days)
    - repetition_monthly: Default 3 (Alert if outfit worn 3+ times in 30 days)
    - underutilized_days: Default 30 (Alert if item not worn for 30+ days)
    - enable_recommendations: Default true (Enable/disable recommendation engine)
    
    Algorithm Steps:
    ----------------
    """
    
    # STEP 1: Get user's notification preferences
    # User can customize these values in Profile settings
    user_prefs = current_user.get("preferences", {})
    notif_settings = user_prefs.get("notifications", {})
    
    # Use user preferences or defaults
    repetition_weekly = notif_settings.get("repetition_weekly", 2)
    repetition_monthly = notif_settings.get("repetition_monthly", 3)
    underutilized_days = notif_settings.get("underutilized_days", 30)
    enable_recommendations = notif_settings.get("enable_recommendations", True)
    
    if not enable_recommendations:
        return {"message": "Recommendations disabled by user"}
    
    # STEP 2: Fetch all user data from local MongoDB
    outfits = await db.outfits.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    wear_history = await db.wear_history.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    all_items = await db.clothing_items.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    # STEP 3: REPETITION DETECTION ALGORITHM
    # Calculate wear frequency for each outfit
    outfit_wear_count = {}
    for log in wear_history:
        if log.get("worn_date"):  # Only count actual worn dates, not scheduled
            outfit_id = log["outfit_id"]
            outfit_wear_count[outfit_id] = outfit_wear_count.get(outfit_id, 0) + 1
    
    # Time window calculations
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)
    
    # Check each outfit for repetition
    for outfit_id, total_count in outfit_wear_count.items():
        outfit = await db.outfits.find_one({"id": outfit_id})
        if not outfit:
            continue
        
        # WEEKLY REPETITION CHECK
        # Count how many times worn in past 7 days
        recent_weekly_wears = [
            log for log in wear_history 
            if log["outfit_id"] == outfit_id 
            and log.get("worn_date") 
            and datetime.fromisoformat(log["worn_date"]) > week_ago
        ]
        
        if len(recent_weekly_wears) >= repetition_weekly:
            # Create repetition notification
            notif = Notification(
                user_id=current_user["id"],
                type="repetition",
                message=f"You've worn '{outfit['name']}' {len(recent_weekly_wears)}x this week. Try mixing it up!",
                related_item_id=outfit_id
            )
            notif_dict = notif.model_dump()
            notif_dict['created_at'] = notif_dict['created_at'].isoformat()
            
            # Avoid duplicate notifications
            existing = await db.notifications.find_one({
                "user_id": current_user["id"],
                "type": "repetition",
                "related_item_id": outfit_id,
                "created_at": {"$gte": week_ago.isoformat()}
            })
            if not existing:
                await db.notifications.insert_one(notif_dict)
        
        # MONTHLY REPETITION CHECK
        recent_monthly_wears = [
            log for log in wear_history 
            if log["outfit_id"] == outfit_id 
            and log.get("worn_date") 
            and datetime.fromisoformat(log["worn_date"]) > month_ago
        ]
        
        if len(recent_monthly_wears) >= repetition_monthly:
            notif = Notification(
                user_id=current_user["id"],
                type="repetition",
                message=f"You've worn '{outfit['name']}' {len(recent_monthly_wears)}x this month. Consider alternatives!",
                related_item_id=outfit_id
            )
            notif_dict = notif.model_dump()
            notif_dict['created_at'] = notif_dict['created_at'].isoformat()
            
            existing = await db.notifications.find_one({
                "user_id": current_user["id"],
                "type": "repetition",
                "related_item_id": outfit_id,
                "created_at": {"$gte": month_ago.isoformat()}
            })
            if not existing:
                await db.notifications.insert_one(notif_dict)
    
    # STEP 4: UNDERUTILIZATION DETECTION ALGORITHM
    # Find items that haven't been worn recently
    for item in all_items:
        # Find all outfits containing this item
        item_outfits = await db.outfits.find({
            "user_id": current_user["id"],
            "$or": [
                {"upper_item_id": item["id"]}, 
                {"lower_item_id": item["id"]}
            ]
        }, {"_id": 0}).to_list(100)
        
        if not item_outfits:
            # Item not in any outfit yet - skip
            continue
        
        # Find the most recent wear date for this item
        last_worn = None
        for outfit in item_outfits:
            logs = [log for log in wear_history if log["outfit_id"] == outfit["id"] and log.get("worn_date")]
            for log in logs:
                worn_date = datetime.fromisoformat(log["worn_date"]) if isinstance(log["worn_date"], str) else log["worn_date"]
                if not last_worn or worn_date > last_worn:
                    last_worn = worn_date
        
        # Calculate days since last worn
        if last_worn:
            days_since_worn = (now - last_worn).days
            if days_since_worn >= underutilized_days:
                # Create underutilized notification
                notif = Notification(
                    user_id=current_user["id"],
                    type="underutilized",
                    message=f"You haven't worn '{item['name']}' in {days_since_worn} days. Time to bring it back!",
                    related_item_id=item["id"]
                )
                notif_dict = notif.model_dump()
                notif_dict['created_at'] = notif_dict['created_at'].isoformat()
                
                # Avoid duplicate notifications
                existing = await db.notifications.find_one({
                    "user_id": current_user["id"],
                    "type": "underutilized",
                    "related_item_id": item["id"],
                    "created_at": {"$gte": (now - timedelta(days=7)).isoformat()}
                })
                if not existing:
                    await db.notifications.insert_one(notif_dict)
    
    # STEP 5: SMART RECOMMENDATION ALGORITHM
    # Generate outfit recommendations based on:
    # - Occasion matching
    # - Least worn items
    # - Diverse color combinations
    
    # Find least worn items
    item_wear_count = {}
    for item in all_items:
        item_wear_count[item["id"]] = 0
        item_outfits = await db.outfits.find({
            "user_id": current_user["id"],
            "$or": [{"upper_item_id": item["id"]}, {"lower_item_id": item["id"]}]
        }, {"_id": 0}).to_list(100)
        
        for outfit in item_outfits:
            wear_count = len([log for log in wear_history if log["outfit_id"] == outfit["id"] and log.get("worn_date")])
            item_wear_count[item["id"]] += wear_count
    
    # Sort items by least worn
    sorted_items = sorted(item_wear_count.items(), key=lambda x: x[1])
    least_worn_ids = [item_id for item_id, count in sorted_items[:5]]  # Top 5 least worn
    
    # Generate recommendations for least worn items
    for item_id in least_worn_ids:
        item = await db.clothing_items.find_one({"id": item_id})
        if not item:
            continue
        
        # Find complementary items
        if item["category"] == "upper":
            # Suggest pairing with lower items
            lower_items = [i for i in all_items if i["category"] == "lower"]
            if lower_items:
                suggestion = lower_items[0]  # Simple pairing logic
                notif = Notification(
                    user_id=current_user["id"],
                    type="recommendation",
                    message=f"Try pairing '{item['name']}' with '{suggestion['name']}' for a fresh look!",
                    related_item_id=item["id"]
                )
                notif_dict = notif.model_dump()
                notif_dict['created_at'] = notif_dict['created_at'].isoformat()
                
                existing = await db.notifications.find_one({
                    "user_id": current_user["id"],
                    "type": "recommendation",
                    "related_item_id": item["id"],
                    "created_at": {"$gte": (now - timedelta(days=3)).isoformat()}
                })
                if not existing:
                    await db.notifications.insert_one(notif_dict)
    
    return {
        "message": "Notifications generated successfully",
        "algorithm": "rule-based",
        "local_processing": True,
        "thresholds_used": {
            "repetition_weekly": repetition_weekly,
            "repetition_monthly": repetition_monthly,
            "underutilized_days": underutilized_days
        }
    }

@api_router.post("/notifications/generate-smart")
async def generate_smart_notifications(current_user: dict = Depends(get_current_user)):
    """
    ENHANCED SMART NOTIFICATION SYSTEM
    ==================================
    
    Generates intelligent, actionable notifications including:
    1. Daily recommendations (morning suggestions)
    2. Scheduled outfit reminders (day before)
    3. Same-day repetition alerts
    4. Monthly repetition tracking
    5. Underutilized outfit alerts
    
    All notifications are interactive and can navigate to Outfit Composer.
    """
    user_id = current_user["id"]
    user_prefs = current_user.get("preferences", {})
    notif_settings = user_prefs.get("notifications", {})
    
    # Get thresholds
    repetition_weekly = notif_settings.get("repetition_weekly", 2)
    repetition_monthly = notif_settings.get("repetition_monthly", 3)
    underutilized_days = notif_settings.get("underutilized_days", 30)
    enable_recommendations = notif_settings.get("enable_recommendations", True)
    
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)
    tomorrow = today_start + timedelta(days=1)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)
    
    # Fetch data
    outfits = await db.outfits.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    wear_history = await db.wear_history.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    notifications_created = []
    
    # 1. DAILY RECOMMENDATION (Morning notification)
    if enable_recommendations and outfits:
        # Check if we already sent today's recommendation
        existing_daily = await db.notifications.find_one({
            "user_id": user_id,
            "type": "daily_recommendation",
            "created_at": {"$gte": today_start.isoformat()}
        })
        
        if not existing_daily:
            # Pick a random outfit or least worn
            outfit_wear_counts = {}
            for log in wear_history:
                if log.get("worn_date"):
                    outfit_id = log["outfit_id"]
                    outfit_wear_counts[outfit_id] = outfit_wear_counts.get(outfit_id, 0) + 1
            
            # Sort outfits by least worn
            sorted_outfits = sorted(outfits, key=lambda o: outfit_wear_counts.get(o["id"], 0))
            recommended_outfit = sorted_outfits[0] if sorted_outfits else None
            
            if recommended_outfit:
                notif = {
                    "id": str(uuid.uuid4()),
                    "user_id": user_id,
                    "type": "daily_recommendation",
                    "message": f"💡 Try wearing '{recommended_outfit['name']}' today!",
                    "outfit_id": recommended_outfit["id"],
                    "action_url": "/composer",
                    "is_read": False,
                    "created_at": now.isoformat()
                }
                await db.notifications.insert_one(notif)
                notifications_created.append("daily_recommendation")
    
    # 2. SCHEDULED OUTFIT REMINDERS (Day before)
    scheduled_tomorrow = [log for log in wear_history 
                         if log.get("scheduled_date") 
                         and isinstance(log.get("scheduled_date"), str)
                         and tomorrow <= datetime.fromisoformat(log["scheduled_date"]) < (tomorrow + timedelta(days=1))]
    
    for log in scheduled_tomorrow:
        # Check if reminder already sent
        existing_reminder = await db.notifications.find_one({
            "user_id": user_id,
            "type": "scheduled",
            "outfit_id": log["outfit_id"],
            "created_at": {"$gte": today_start.isoformat()}
        })
        
        if not existing_reminder:
            outfit = await db.outfits.find_one({"id": log["outfit_id"]}, {"_id": 0})
            if outfit:
                notif = {
                    "id": str(uuid.uuid4()),
                    "user_id": user_id,
                    "type": "scheduled",
                    "message": f"📅 Reminder: '{outfit['name']}' is scheduled for tomorrow!",
                    "outfit_id": outfit["id"],
                    "action_url": "/composer",
                    "is_read": False,
                    "created_at": now.isoformat()
                }
                await db.notifications.insert_one(notif)
                notifications_created.append("scheduled_reminder")
    
    # 3. SAME-DAY REPETITION ALERT
    today_logs = [log for log in wear_history 
                 if log.get("worn_date") 
                 and isinstance(log.get("worn_date"), str)
                 and today_start <= datetime.fromisoformat(log["worn_date"]) < today_end]
    
    outfit_today_count = {}
    for log in today_logs:
        outfit_id = log["outfit_id"]
        outfit_today_count[outfit_id] = outfit_today_count.get(outfit_id, 0) + 1
    
    for outfit_id, count in outfit_today_count.items():
        if count >= 2:  # Worn twice same day
            existing_alert = await db.notifications.find_one({
                "user_id": user_id,
                "type": "repetition",
                "outfit_id": outfit_id,
                "created_at": {"$gte": today_start.isoformat()}
            })
            
            if not existing_alert:
                outfit = await db.outfits.find_one({"id": outfit_id}, {"_id": 0})
                if outfit:
                    notif = {
                        "id": str(uuid.uuid4()),
                        "user_id": user_id,
                        "type": "repetition",
                        "message": f"⚠️ You've worn '{outfit['name']}' {count}x today. Try something different!",
                        "outfit_id": outfit["id"],
                        "action_url": "/composer",
                        "is_read": False,
                        "created_at": now.isoformat()
                    }
                    await db.notifications.insert_one(notif)
                    notifications_created.append("same_day_repetition")
    
    # 4. MONTHLY REPETITION ALERT
    for outfit in outfits:
        monthly_wears = [log for log in wear_history 
                        if log["outfit_id"] == outfit["id"] 
                        and log.get("worn_date")
                        and isinstance(log.get("worn_date"), str)
                        and datetime.fromisoformat(log["worn_date"]) > month_ago]
        
        if len(monthly_wears) >= repetition_monthly:
            existing_alert = await db.notifications.find_one({
                "user_id": user_id,
                "type": "repetition",
                "outfit_id": outfit["id"],
                "created_at": {"$gte": week_ago.isoformat()}  # Don't spam
            })
            
            if not existing_alert:
                notif = {
                    "id": str(uuid.uuid4()),
                    "user_id": user_id,
                    "type": "repetition",
                    "message": f"🔁 '{outfit['name']}' worn {len(monthly_wears)}x this month. Consider alternatives!",
                    "outfit_id": outfit["id"],
                    "action_url": "/composer",
                    "is_read": False,
                    "created_at": now.isoformat()
                }
                await db.notifications.insert_one(notif)
                notifications_created.append("monthly_repetition")
    
    # 5. WEEKLY UNDERUTILIZED OUTFIT ALERT
    underutilized_threshold = now - timedelta(days=underutilized_days)
    
    for outfit in outfits:
        # Find last time this outfit was worn
        outfit_logs = [log for log in wear_history 
                      if log["outfit_id"] == outfit["id"] 
                      and log.get("worn_date")]
        
        if outfit_logs:
            latest_log = max(outfit_logs, key=lambda l: datetime.fromisoformat(l["worn_date"]) if isinstance(l.get("worn_date"), str) else l["worn_date"])
            last_worn = datetime.fromisoformat(latest_log["worn_date"]) if isinstance(latest_log.get("worn_date"), str) else latest_log["worn_date"]
            
            if last_worn.tzinfo is None:
                last_worn = last_worn.replace(tzinfo=timezone.utc)
            
            days_since = (now - last_worn).days
            
            if days_since >= underutilized_days:
                # Check if we sent alert recently
                existing_alert = await db.notifications.find_one({
                    "user_id": user_id,
                    "type": "underutilized",
                    "outfit_id": outfit["id"],
                    "created_at": {"$gte": week_ago.isoformat()}
                })
                
                if not existing_alert:
                    notif = {
                        "id": str(uuid.uuid4()),
                        "user_id": user_id,
                        "type": "underutilized",
                        "message": f"👕 Haven't worn '{outfit['name']}' in {days_since} days. Give it some love!",
                        "outfit_id": outfit["id"],
                        "action_url": "/composer",
                        "is_read": False,
                        "created_at": now.isoformat()
                    }
                    await db.notifications.insert_one(notif)
                    notifications_created.append("underutilized")
    
    return {
        "message": "Smart notifications generated",
        "notifications_created": notifications_created,
        "count": len(notifications_created)
    }

# ============ RECOMMENDATIONS API ============

@api_router.get("/recommendations/daily")
async def get_daily_recommendations(current_user: dict = Depends(get_current_user)):
    """
    Get daily outfit recommendations based on:
    - Genre/Style matching (Casual, Formal, Sporty, Party, Business, Street Style)
    - Event/Occasion matching (Work, Date, Gym, Interview, Casual Outing)
    - Underutilized items (items not worn recently)
    """
    user_id = current_user["id"]
    user_prefs = current_user.get("preferences", {})
    notif_settings = user_prefs.get("notifications", {})
    
    # Get user style preferences
    preferred_styles = user_prefs.get("preferred_styles", [])
    preferred_occasions = user_prefs.get("preferred_occasions", [])
    favorite_colors = user_prefs.get("favorite_colors", [])
    
    # Get thresholds
    underutilized_days = notif_settings.get("underutilized_days", 14)
    
    # Fetch user data
    outfits = await db.outfits.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    wear_history = await db.wear_history.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    all_items = await db.clothing_items.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    if not outfits or not all_items:
        return {
            "genre_based": [],
            "event_based": [],
            "underutilized": []
        }
    
    # Calculate wear counts for outfits
    outfit_wear_count = {}
    for log in wear_history:
        if log.get("worn_date"):
            outfit_id = log["outfit_id"]
            outfit_wear_count[outfit_id] = outfit_wear_count.get(outfit_id, 0) + 1
    
    # Calculate last worn dates for items
    item_last_worn = {}
    now = datetime.now(timezone.utc)
    
    for item in all_items:
        item_outfits = [o for o in outfits if o.get("upper_item_id") == item["id"] or o.get("lower_item_id") == item["id"]]
        
        last_worn = None
        for outfit in item_outfits:
            logs = [log for log in wear_history if log["outfit_id"] == outfit["id"] and log.get("worn_date")]
            for log in logs:
                worn_date = datetime.fromisoformat(log["worn_date"]) if isinstance(log["worn_date"], str) else log["worn_date"]
                # Ensure timezone awareness
                if worn_date.tzinfo is None:
                    worn_date = worn_date.replace(tzinfo=timezone.utc)
                if not last_worn or worn_date > last_worn:
                    last_worn = worn_date
        
        if last_worn:
            days_since = (now - last_worn).days
            item_last_worn[item["id"]] = days_since
        else:
            item_last_worn[item["id"]] = 9999  # Never worn
    
    # Helper function to enrich outfit with item details
    async def enrich_outfit(outfit):
        upper_item = None
        lower_item = None
        
        if outfit.get("upper_item_id"):
            upper_item = await db.clothing_items.find_one({"id": outfit["upper_item_id"]}, {"_id": 0})
        if outfit.get("lower_item_id"):
            lower_item = await db.clothing_items.find_one({"id": outfit["lower_item_id"]}, {"_id": 0})
        
        return {
            **outfit,
            "upper_item": upper_item,
            "lower_item": lower_item,
            "wear_count": outfit_wear_count.get(outfit["id"], 0)
        }
    
    # GENRE-BASED RECOMMENDATIONS (Prioritize user's preferred styles)
    # If user has preferred styles, put them first
    if preferred_styles:
        genre_styles = preferred_styles + [s for s in ["Casual", "Formal", "Sporty", "Party", "Business", "Street Style"] if s not in preferred_styles]
    else:
        genre_styles = ["Casual", "Formal", "Sporty", "Party", "Business", "Street Style"]
    
    genre_recommendations = []
    
    for genre in genre_styles:
        # Find outfits with this genre in tags or items with this style
        matching_outfits = []
        
        for outfit in outfits:
            preference_bonus = 0
            
            # Check outfit tags
            if genre.lower() in [t.lower() for t in outfit.get("tags", [])]:
                matching_outfits.append(outfit)
                continue
            
            # Check item styles
            upper_item = next((i for i in all_items if i["id"] == outfit.get("upper_item_id")), None)
            lower_item = next((i for i in all_items if i["id"] == outfit.get("lower_item_id")), None)
            
            upper_style = upper_item.get("style") if upper_item else None
            lower_style = lower_item.get("style") if lower_item else None
            
            # Check if colors match preferences
            upper_color = upper_item.get("color") if upper_item else None
            lower_color = lower_item.get("color") if lower_item else None
            
            if upper_style and upper_style.lower() == genre.lower():
                matching_outfits.append(outfit)
            elif lower_style and lower_style.lower() == genre.lower():
                matching_outfits.append(outfit)
        
        if matching_outfits:
            # Sort by least worn, but prioritize preferred colors
            def sort_key(o):
                wear_count = outfit_wear_count.get(o["id"], 0)
                # Bonus for favorite colors
                upper = next((i for i in all_items if i["id"] == o.get("upper_item_id")), None)
                lower = next((i for i in all_items if i["id"] == o.get("lower_item_id")), None)
                color_bonus = 0
                if favorite_colors:
                    if upper and upper.get("color") in favorite_colors:
                        color_bonus -= 100  # Negative to prioritize
                    if lower and lower.get("color") in favorite_colors:
                        color_bonus -= 100
                return wear_count + color_bonus
            
            matching_outfits.sort(key=sort_key)
            best_match = matching_outfits[0]
            enriched = await enrich_outfit(best_match)
            genre_recommendations.append({
                "genre": genre,
                "outfit": enriched,
                "is_preferred": genre in preferred_styles  # Flag to show user this matches their preference
            })
    
    # EVENT-BASED RECOMMENDATIONS (Prioritize user's preferred occasions)
    if preferred_occasions:
        event_occasions = preferred_occasions + [e for e in ["Work", "Date", "Gym", "Interview", "Casual Outing"] if e not in preferred_occasions]
    else:
        event_occasions = ["Work", "Date", "Gym", "Interview", "Casual Outing"]
    
    event_recommendations = []
    
    for event in event_occasions:
        matching_outfits = []
        
        for outfit in outfits:
            # Check outfit occasion
            occasion = outfit.get("occasion")
            if occasion and occasion.lower() == event.lower():
                matching_outfits.append(outfit)
                continue
            
            # Check outfit tags
            if event.lower() in [t.lower() for t in outfit.get("tags", [])]:
                matching_outfits.append(outfit)
                continue
            
            # Check item occasions
            upper_item = next((i for i in all_items if i["id"] == outfit.get("upper_item_id")), None)
            lower_item = next((i for i in all_items if i["id"] == outfit.get("lower_item_id")), None)
            
            upper_occasion = upper_item.get("occasion") if upper_item else None
            lower_occasion = lower_item.get("occasion") if lower_item else None
            
            if upper_occasion and upper_occasion.lower() == event.lower():
                matching_outfits.append(outfit)
            elif lower_occasion and lower_occasion.lower() == event.lower():
                matching_outfits.append(outfit)
        
        if matching_outfits:
            matching_outfits.sort(key=lambda o: outfit_wear_count.get(o["id"], 0))
            best_match = matching_outfits[0]
            enriched = await enrich_outfit(best_match)
            event_recommendations.append({
                "event": event,
                "outfit": enriched
            })
    
    # UNDERUTILIZED RECOMMENDATIONS
    underutilized_recommendations = []
    
    # Find outfits with underutilized items
    for outfit in outfits:
        upper_days = item_last_worn.get(outfit.get("upper_item_id"), 0)
        lower_days = item_last_worn.get(outfit.get("lower_item_id"), 0)
        
        max_days = max(upper_days, lower_days)
        
        if max_days >= underutilized_days:
            enriched = await enrich_outfit(outfit)
            enriched["days_since_worn"] = max_days
            underutilized_recommendations.append(enriched)
    
    # Sort by most underutilized
    underutilized_recommendations.sort(key=lambda o: o.get("days_since_worn", 0), reverse=True)
    underutilized_recommendations = underutilized_recommendations[:5]  # Top 5
    
    # RECOMMENDED ITEMS (from user's closet + library based on preferences)
    recommended_items = []
    
    # Get items from user's closet that match preferences
    user_items = list(all_items)  # Already fetched
    
    # Get library items that match user's gender and preferences
    library_query = {"gender": user_prefs.get("sex", "male")}
    library_items = await db.library_items.find(library_query, {"_id": 0}).to_list(100)
    
    # Combine user items and library items
    combined_items = user_items + library_items
    
    # Score items based on preferences
    scored_items = []
    for item in combined_items:
        score = 0
        
        # Style match
        if item.get("style") in preferred_styles:
            score += 50
        
        # Occasion match
        if item.get("occasion") in preferred_occasions:
            score += 50
        
        # Color match
        if item.get("color") in favorite_colors:
            score += 30
        
        # Prefer items not yet in user's closet (library items)
        is_library = "uploaded_by" in item
        if is_library:
            # Check if user already has this library item
            already_has = any(u["modelUrl"] == item["modelUrl"] for u in user_items)
            if not already_has:
                score += 20
        
        if score > 0:
            scored_items.append({
                "item": item,
                "score": score,
                "is_library": is_library,
                "match_reason": []
            })
            
            # Add match reasons
            if item.get("style") in preferred_styles:
                scored_items[-1]["match_reason"].append(f"Style: {item.get('style')}")
            if item.get("occasion") in preferred_occasions:
                scored_items[-1]["match_reason"].append(f"Occasion: {item.get('occasion')}")
            if item.get("color") in favorite_colors:
                scored_items[-1]["match_reason"].append(f"Color: {item.get('color')}")
    
    # Sort by score and take top 4-5
    scored_items.sort(key=lambda x: x["score"], reverse=True)
    recommended_items = scored_items[:5]
    
    return {
        "genre_based": genre_recommendations[:6],  # Limit to 6
        "event_based": event_recommendations[:5],  # Limit to 5
        "underutilized": underutilized_recommendations,
        "recommended_items": recommended_items  # NEW: Individual item recommendations
    }

# ============ DASHBOARD STATS ============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Count items
    total_items = await db.clothing_items.count_documents({"user_id": current_user["id"]})
    upper_items = await db.clothing_items.count_documents({"user_id": current_user["id"], "category": "upper"})
    lower_items = await db.clothing_items.count_documents({"user_id": current_user["id"], "category": "lower"})
    
    # Count outfits
    total_outfits = await db.outfits.count_documents({"user_id": current_user["id"]})
    
    # Count wear logs this month
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    wear_logs = await db.wear_history.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    this_month_wears = 0
    for log in wear_logs:
        if log.get("worn_date"):
            worn_date = datetime.fromisoformat(log["worn_date"])
            # Ensure timezone awareness
            if worn_date.tzinfo is None:
                worn_date = worn_date.replace(tzinfo=timezone.utc)
            if worn_date >= month_start:
                this_month_wears += 1
    
    # Get most worn outfit
    outfit_counts = {}
    for log in wear_logs:
        if log.get("worn_date"):
            outfit_id = log["outfit_id"]
            outfit_counts[outfit_id] = outfit_counts.get(outfit_id, 0) + 1
    
    most_worn_outfit = None
    if outfit_counts:
        most_worn_id = max(outfit_counts, key=outfit_counts.get)
        most_worn_outfit = await db.outfits.find_one({"id": most_worn_id}, {"_id": 0})
        if most_worn_outfit:
            most_worn_outfit["wear_count"] = outfit_counts[most_worn_id]
    
    # Get unread notifications count
    unread_notifications = await db.notifications.count_documents({
        "user_id": current_user["id"],
        "is_read": False
    })
    
    return {
        "total_items": total_items,
        "upper_items": upper_items,
        "lower_items": lower_items,
        "total_outfits": total_outfits,
        "this_month_wears": this_month_wears,
        "most_worn_outfit": most_worn_outfit,
        "unread_notifications": unread_notifications
    }

# ============ REAL-TIME NOTIFICATION SYSTEM ============

# Store for user notification events (in-memory for local use)
user_notification_events: Dict[str, asyncio.Event] = defaultdict(asyncio.Event)
user_notification_counts: Dict[str, int] = {}

async def get_user_unread_count(user_id: str) -> int:
    """Get the unread notification count for a user"""
    count = await db.notifications.count_documents({
        "user_id": user_id,
        "is_read": False
    })
    return count

@api_router.get("/notifications/count")
async def get_notification_count(current_user: dict = Depends(get_current_user)):
    """Quick endpoint to check unread notification count"""
    count = await get_user_unread_count(current_user["id"])
    return {"unread_count": count}


@app.websocket("/ws/notifications")
async def websocket_notifications(ws: WebSocket):
    """WebSocket endpoint for real-time notifications.

    Client should connect with a query parameter `token=<jwt>` obtained from login/register.
    Example: ws://localhost:8000/ws/notifications?token=eyJ...
    """
    # Extract token from query params
    token = ws.query_params.get("token")
    if not token:
        await ws.close(code=1008)
        return

    # Validate token and get user id
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            await ws.close(code=1008)
            return
    except JWTError:
        await ws.close(code=1008)
        return

    # Accept connection
    await ws.accept()

    # Register websocket
    user_websockets[user_id].add(ws)
    logger.info(f"WebSocket connected for user {user_id}. Total connections: {len(user_websockets[user_id])}")

    try:
        while True:
            try:
                msg = await ws.receive_text()
                # Keep-alive or client pings can be ignored; optionally handle commands
                # For now, we simply ignore incoming messages
            except WebSocketDisconnect:
                break
            except Exception:
                # Ignore other receive errors and continue
                await asyncio.sleep(0.1)
                continue
    finally:
        # Cleanup on disconnect
        try:
            user_websockets[user_id].discard(ws)
        except Exception:
            pass
        logger.info(f"WebSocket disconnected for user {user_id}. Remaining: {len(user_websockets[user_id])}")

@api_router.get("/notifications/stream")
async def notification_stream(current_user: dict = Depends(get_current_user)):
    """
    Server-Sent Events endpoint for real-time notifications.
    Works completely offline when connected to local backend.
    """
    user_id = current_user["id"]
    
    async def event_generator():
        # Send initial count
        count = await get_user_unread_count(user_id)
        yield f"data: {json.dumps({'type': 'count', 'unread_count': count})}\n\n"
        
        # Keep connection alive and send updates
        last_count = count
        while True:
            await asyncio.sleep(5)  # Check every 5 seconds
            current_count = await get_user_unread_count(user_id)
            
            if current_count != last_count:
                yield f"data: {json.dumps({'type': 'update', 'unread_count': current_count, 'changed': current_count - last_count})}\n\n"
                last_count = current_count
            else:
                # Send heartbeat to keep connection alive
                yield f"data: {json.dumps({'type': 'heartbeat'})}\n\n"
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

# Background task to watch MongoDB changes and trigger notifications
async def watch_database_changes():
    """
    MongoDB Change Stream watcher for real-time notification triggers.
    Watches for new wear history entries to auto-generate notifications.
    """
    logger.info("Starting MongoDB Change Stream watcher...")
    
    try:
        # Watch for changes in wear_history collection
        async with db.wear_history.watch() as change_stream:
            async for change in change_stream:
                if change["operationType"] == "insert":
                    doc = change["fullDocument"]
                    user_id = doc.get("user_id")
                    
                    if user_id:
                        logger.info(f"New wear history detected for user {user_id}, triggering notification generation...")
                        
                        # Auto-generate notifications for this user
                        try:
                            user = await db.users.find_one({"id": user_id})
                            if user:
                                # Signal that user has new activity
                                if user_id in user_notification_events:
                                    user_notification_events[user_id].set()
                        except Exception as e:
                            logger.error(f"Error processing change stream event: {e}")
                            
    except Exception as e:
        logger.error(f"Change stream error: {e}")
        # Retry after a delay
        await asyncio.sleep(5)

# Start background task on app startup
@app.on_event("startup")
async def startup_event():
    """Start background tasks on application startup"""
    logger.info("LumeCloset Backend starting up...")
    
    # Start change stream watcher (optional - only if MongoDB supports replica sets)
    try:
        # Test if change streams are available
        # Note: Change streams require MongoDB replica set or sharded cluster
        # For standalone MongoDB, we use polling-based approach instead
        server_info = await client.server_info()
        logger.info(f"Connected to MongoDB version: {server_info.get('version')}")
        
        # Don't start change stream for standalone MongoDB - use polling instead
        logger.info("Using polling-based notification system (compatible with standalone MongoDB)")
    except Exception as e:
        logger.warning(f"MongoDB setup note: {e}")

# Mount static files
app.mount("/api/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()


# ============ NOTIFICATION CREATION ENDPOINTS ============

@api_router.post("/notifications/recommendations")
async def create_recommendation_notifications(current_user: dict = Depends(get_current_user)):
    """Creates notifications for all daily recommendations including most-worn alerts and repetition detection."""
    user_id = current_user["id"]
    notifications_created = []
    now = datetime.now(timezone.utc)
    
    # Get recommendations
    user_prefs = current_user.get("preferences", {})
    preferred_styles = user_prefs.get("preferred_styles", [])
    preferred_occasions = user_prefs.get("preferred_occasions", [])
    
    # Fetch user data
    outfits = await db.outfits.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    wear_history = await db.wear_history.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    if not outfits:
        return {"message": "No outfits found", "count": 0}
    
    # Calculate wear counts
    outfit_wear_count = {}
    for log in wear_history:
        if log.get("worn_date"):
            outfit_id = log.get("outfit_id")
            if outfit_id:
                outfit_wear_count[outfit_id] = outfit_wear_count.get(outfit_id, 0) + 1
    
    # ========== MOST WORN ALERT ==========
    # Alert user about their most worn outfit (merged from /notifications/most-worn)
    if outfit_wear_count:
        most_worn_id = max(outfit_wear_count, key=outfit_wear_count.get)
        most_worn_outfit = await db.outfits.find_one({"id": most_worn_id})
        wear_count = outfit_wear_count[most_worn_id]
        
        # Check if notification already exists today
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        existing_most_worn = await db.notifications.find_one({
            "user_id": user_id,
            "type": "repetition",
            "outfit_id": most_worn_id,
            "message": {"$regex": "🏆"}  # Check for trophy emoji from most_worn alerts
        })
        
        if most_worn_outfit and not existing_most_worn:
            notif = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "type": "repetition",
                "message": f"🏆 Your most worn outfit: '{most_worn_outfit['name']}' ({wear_count}x total). Consider trying something different for variety!",
                "related_item_id": most_worn_id,
                "outfit_id": most_worn_id,
                "action_url": "/composer",
                "is_read": False,
                "created_at": now.isoformat()
            }
            await db.notifications.insert_one(notif)
            notifications_created.append(notif)
            try:
                await notify_user(user_id, {"type": "notification", "notification": notif})
            except Exception:
                logger.debug("notify_user failed for most-worn alert (no active websockets?)")
    
    underutilized_days = user_prefs.get("notifications", {}).get("underutilized_days", 30)
    underutilized_threshold = now - timedelta(days=underutilized_days)
    
    # Create notifications for underutilized outfits
    for outfit in outfits:
        outfit_logs = [log for log in wear_history 
                      if log["outfit_id"] == outfit["id"] 
                      and log.get("worn_date")]
        
        if not outfit_logs:
            # Never worn - suggest it
            notif = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "type": "recommendation",
                "message": f"💫 Try your outfit '{outfit['name']}' - it's never been worn yet!",
                "related_item_id": outfit["id"],
                "outfit_id": outfit["id"],
                "action_url": "/composer",
                "is_read": False,
                "created_at": now.isoformat()
            }
            # Check for duplicates
            existing = await db.notifications.find_one({
                "user_id": user_id,
                "type": "recommendation",
                "outfit_id": outfit["id"],
                "created_at": {"$gte": (now - timedelta(days=1)).isoformat()}
            })
            if not existing:
                await db.notifications.insert_one(notif)
                notifications_created.append(notif)
        else:
            latest_log = max(outfit_logs, key=lambda l: datetime.fromisoformat(l["worn_date"]) if isinstance(l.get("worn_date"), str) else l["worn_date"])
            last_worn = datetime.fromisoformat(latest_log["worn_date"]) if isinstance(latest_log.get("worn_date"), str) else latest_log["worn_date"]
            
            if last_worn.tzinfo is None:
                last_worn = last_worn.replace(tzinfo=timezone.utc)
            
            days_since = (now - last_worn).days
            
            if days_since >= underutilized_days:
                notif = {
                    "id": str(uuid.uuid4()),
                    "user_id": user_id,
                    "type": "recommendation",
                    "message": f"👕 Haven't worn '{outfit['name']}' in {days_since} days. Give it some love!",
                    "related_item_id": outfit["id"],
                    "outfit_id": outfit["id"],
                    "action_url": "/composer",
                    "is_read": False,
                    "created_at": now.isoformat()
                }
                # Check for duplicates
                existing = await db.notifications.find_one({
                    "user_id": user_id,
                    "type": "recommendation",
                    "outfit_id": outfit["id"],
                    "created_at": {"$gte": (now - timedelta(days=1)).isoformat()}
                })
                if not existing:
                    await db.notifications.insert_one(notif)
                    await db.notifications.insert_one(notif)
                    notifications_created.append(notif)
                    # Push notification via websocket if user connected
                    try:
                        await notify_user(user_id, {"type": "notification", "notification": notif})
                    except Exception:
                        logger.debug("notify_user failed for recommendations (no active websockets?)")
    
    logger.info(f"Created {len(notifications_created)} recommendation notifications for user {user_id}")
    
    return {
        "message": f"Created {len(notifications_created)} recommendation notifications",
        "count": len(notifications_created),
        "notifications": notifications_created
    }

