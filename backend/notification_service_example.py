"""
Notification Service Add-on for LumeCloset Backend
Stores Most Worn and Recommendations as Notifications
"""

# Add these endpoints to server.py after the existing /notifications routes

from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone
import uuid

# Example route to create a "Most Worn" notification
# POST /api/notifications/most-worn
async def create_most_worn_notification(
    current_user: dict = Depends(get_current_user)
):
    """
    Creates a notification for the most worn outfit.
    Called after dashboard stats are calculated.
    """
    user_id = current_user["id"]
    
    # Get wear history
    wear_history = await db.wear_history.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    if not wear_history:
        raise HTTPException(status_code=404, detail="No wear history found")
    
    # Calculate outfit wear counts
    outfit_wear_count = {}
    for log in wear_history:
        outfit_id = log.get("outfit_id")
        if outfit_id:
            outfit_wear_count[outfit_id] = outfit_wear_count.get(outfit_id, 0) + 1
    
    if not outfit_wear_count:
        raise HTTPException(status_code=404, detail="No wear data found")
    
    # Find most worn outfit
    most_worn_id = max(outfit_wear_count, key=outfit_wear_count.get)
    most_worn_outfit = await db.outfits.find_one({"id": most_worn_id})
    
    if not most_worn_outfit:
        raise HTTPException(status_code=404, detail="Outfit not found")
    
    wear_count = outfit_wear_count[most_worn_id]
    
    # Check if notification already exists for today
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    existing = await db.notifications.find_one({
        "user_id": user_id,
        "type": "most_worn",
        "related_item_id": most_worn_id,
        "created_at": {"$gte": today.isoformat()}
    })
    
    if existing:
        return {"message": "Most worn notification already created today"}
    
    # Create notification
    notif = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "most_worn",
        "message": f"🏆 Your most worn outfit: '{most_worn_outfit['name']}' ({wear_count}x worn)",
        "related_item_id": most_worn_id,
        "outfit_id": most_worn_id,
        "action_url": "/composer",
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.notifications.insert_one(notif)
    
    return {
        "message": "Most worn notification created",
        "notification": notif
    }


# Example route to create recommendation notifications
# POST /api/notifications/recommendations
async def create_recommendation_notifications(
    current_user: dict = Depends(get_current_user)
):
    """
    Creates notifications for daily recommendations.
    Stores all recommendations as individual notifications.
    """
    user_id = current_user["id"]
    
    # Get recommendations from /recommendations/daily endpoint
    # This is pseudo-code; in reality call get_daily_recommendations function
    recommendations_data = await get_daily_recommendations(current_user)
    
    notifications_created = []
    
    # Genre-based recommendations
    for rec in recommendations_data.get("genre_based", []):
        if rec.get("is_preferred"):  # Only notify for preferred matches
            notif = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "type": "recommendation",
                "message": f"✨ New {rec['genre']} style outfit: '{rec['outfit']['name']}' - Matches your preferences!",
                "related_item_id": rec["outfit"]["id"],
                "outfit_id": rec["outfit"]["id"],
                "action_url": "/composer",
                "is_read": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.notifications.insert_one(notif)
            notifications_created.append(notif)
    
    # Event-based recommendations
    for rec in recommendations_data.get("event_based", []):
        notif = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "type": "recommendation",
            "message": f"📅 Great outfit for {rec['event']}: '{rec['outfit']['name']}'",
            "related_item_id": rec["outfit"]["id"],
            "outfit_id": rec["outfit"]["id"],
            "action_url": "/composer",
            "is_read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notif)
        notifications_created.append(notif)
    
    # Underutilized recommendations
    for outfit in recommendations_data.get("underutilized", []):
        notif = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "type": "recommendation",
            "message": f"👕 Haven't worn '{outfit['name']}' in {outfit.get('days_since_worn', 0)} days. Give it a try!",
            "related_item_id": outfit["id"],
            "outfit_id": outfit["id"],
            "action_url": "/composer",
            "is_read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notif)
        notifications_created.append(notif)
    
    return {
        "message": f"Created {len(notifications_created)} recommendation notifications",
        "count": len(notifications_created),
        "notifications": notifications_created
    }


# Usage in Dashboard:
# 1. Call POST /api/notifications/most-worn after fetchData
# 2. Call POST /api/notifications/recommendations after fetchData
# 3. Call GET /api/notifications to display all alerts
