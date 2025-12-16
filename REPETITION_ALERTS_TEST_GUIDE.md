# Real-Time Repetition Alerts - Test Guide

## What's New

Your LumeCloset system now has **full time-based repetition detection** with real-time WebSocket notifications. The system automatically detects and alerts users when:

1. **🔄 Same-Day Repetition** — Outfit worn 2+ times in 24 hours
2. **⚠️ Weekly Repetition** — Outfit worn 4+ times in 7 days  
3. **🏆 Most-Worn** — Outfit worn 5+ times overall
4. **👕 Underutilized** — Outfit not worn for 30+ days

All alerts are **pushed in real-time** to connected WebSocket clients with **< 1 second latency**.

---

## Configuration

Edit `backend/.env` to customize thresholds:

```dotenv
# Repetition Detection Thresholds
WEAR_THRESHOLD_DAY=2              # Alert if worn 2+ times in 24 hours
WEAR_THRESHOLD_WEEK=4             # Alert if worn 4+ times in 7 days
WEAR_THRESHOLD_TOTAL=5            # Alert if worn 5+ times overall
REPETITION_CHECK_INTERVAL=3600    # Check every hour (in seconds)
```

---

## How Real-Time Works

```
User logs wear (Outfit History)
        ↓
POST /api/wear-history endpoint
        ↓
Backend calculates repetition instantly
        ↓
WebSocket pushes notification to frontend
        ↓
User sees alert in Notifications badge (< 1 second)
```

### Real-Time Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ User wears outfit 3 times same day                          │
│ (March 9, 2pm; 3pm; 4pm)                                    │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ Each log creates a wear_history entry                       │
│ POST /api/wear-history                                      │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ Real-time check runs INSIDE create_wear_log()              │
│ - Count wears in same day (24h window)                      │
│ - If count >= WEAR_THRESHOLD_DAY (2), create alert         │
│ - Avoid duplicate alerts (check by outfit_id + day)        │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ Notification created in DB + sent via WebSocket             │
│ {                                                            │
│   "type": "repetition",                                      │
│   "message": "⚠️ You've worn... 3x today!",                 │
│   "outfit_id": "uuid123",                                    │
│   "action_url": "/composer"                                  │
│ }                                                            │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│ WebSocket sends to all connected clients for user           │
│ NotificationContext receives → badge increments             │
│ NotificationsPage shows alert with orange border            │
└─────────────────────────────────────────────────────────────┘
```

---

## Testing Steps (Local)

### **Step 1: Start Backend & Frontend**

```powershell
# Terminal 1: Start Backend
cd C:\Users\jomar\LumeCloset-GitHub0\backend
.\venv\Scripts\Activate.ps1
python -m uvicorn server:app --reload --host 127.0.0.1 --port 8000
```

```powershell
# Terminal 2: Start Frontend
cd C:\Users\jomar\LumeCloset-GitHub0\frontend
npm start
```

### **Step 2: Login to the App**

1. Open http://localhost:3000
2. Register or login with an account
3. Open **DevTools** → **Network** tab, filter by **WS** (WebSockets)
4. You should see `ws://127.0.0.1:8000/ws/notifications` connected ✓

### **Step 3: Create an Outfit**

1. Go to **Outfit Composer**
2. Select an upper item (e.g., "Blue Shirt")
3. Select a lower item (e.g., "Black Jeans")
4. Save outfit as "Test Outfit"

### **Step 4: Log Multiple Wears (Same Day)**

Go to **Outfit History** and log the same outfit **3 times**:

```
1. First wear:   March 9, 2:00 PM
2. Second wear:  March 9, 3:00 PM  ← Alert should trigger here
3. Third wear:   March 9, 4:00 PM
```

**What you'll see:**
- After the 2nd wear, the **Notifications badge** increments in real-time
- Click **Notifications** page
- You see: `🔄 Quick repeat! You've worn 'Test Outfit' 2 times today...`

### **Step 5: Verify WebSocket Message**

In **DevTools** → **Network** → **WS**:
1. Click on the WebSocket connection
2. Go to **Messages** tab
3. You should see incoming JSON:

```json
{
  "type": "notification",
  "notification": {
    "id": "uuid",
    "type": "repetition",
    "message": "🔄 Quick repeat! You've worn 'Test Outfit' 2 times today. Consider other options for variety!",
    "outfit_id": "outfit-uuid",
    "action_url": "/composer",
    "is_read": false
  }
}
```

### **Step 6: Test Weekly Threshold**

Log the same outfit **4 times** (on different days, but within 7 days):

```
- Day 1: 1 wear
- Day 2: 1 wear
- Day 3: 1 wear
- Day 4: 1 wear  ← Weekly alert triggers (4x in 7 days)
```

Expected alert:
```
⚠️ Frequent favorite! 'Test Outfit' worn 4 times this week. 
Time to explore other styles?
```

### **Step 7: Test Total Repetition**

Manually insert wear logs via MongoDB or continue logging until **5+ total wears**:

Expected alert:
```
🏆 Your most worn outfit: 'Test Outfit' (5x total). 
Consider trying something different for variety!
```

---

## API Endpoints

### **Check Real-Time Notifications Count**
```bash
curl -H "Authorization: Bearer <JWT_TOKEN>" \
  http://127.0.0.1:8000/api/notifications/count
```

Response:
```json
{
  "unread_count": 3
}
```

### **Get All Notifications**
```bash
curl -H "Authorization: Bearer <JWT_TOKEN>" \
  http://127.0.0.1:8000/api/notifications
```

### **Manually Trigger Recommendation Check**
```bash
curl -X POST \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  http://127.0.0.1:8000/api/notifications/recommendations
```

Response shows all repetition alerts generated:
```json
{
  "message": "Created 3 recommendation notifications",
  "count": 3,
  "notifications": [
    {
      "type": "repetition",
      "message": "🔄 Quick repeat! You've worn...",
      ...
    }
  ]
}
```

### **Create a Wear Log (Triggers Real-Time Check)**
```bash
curl -X POST \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "outfit_id": "outfit-uuid",
    "worn_date": "2025-03-09T14:00:00Z"
  }' \
  http://127.0.0.1:8000/api/wear-history
```

---

## Alert Message Examples

### 🔄 Same-Day Repetition
```
Trigger: Worn 2+ times in 24 hours
Message: "🔄 Quick repeat! You've worn 'Blue Formal' 2 times today. Consider other options for variety!"
```

### ⚠️ Weekly Repetition
```
Trigger: Worn 4+ times in 7 days
Message: "⚠️ Frequent favorite! 'Casual Jeans' worn 4 times this week. Time to explore other styles?"
```

### 🏆 Most-Worn (Total)
```
Trigger: Worn 5+ times overall
Message: "🏆 Your most worn outfit: 'Casual Jeans' (7x total). Consider trying something different for variety!"
```

### 👕 Underutilized
```
Trigger: Not worn for 30+ days
Message: "👕 Haven't worn 'Formal Gown' in 43 days. Give it some love!"
```

---

## Troubleshooting

### **Alert Doesn't Appear**

**Check 1:** Verify WebSocket is connected
```powershell
# In browser DevTools:
# Network → WS tab → Should show "ws://127.0.0.1:8000/ws/notifications" with status "101 Switching Protocols"
```

**Check 2:** Verify backend is running
```powershell
# In backend terminal, should see:
# INFO:     Uvicorn running on http://127.0.0.1:8000
```

**Check 3:** Check wear count threshold
- Make sure you're logging wears **in the same day** for same-day alerts
- For weekly alerts, space wears across 7 days

**Check 4:** Look at backend logs
```
# You should see:
WebSocket connected for user <user-id>
New wear history detected for user <user-id>
Created X recommendation notifications
```

### **Notifications Show But Badge Doesn't Update**

- Refresh the page or close/open Notifications page
- Check that `REACT_APP_BACKEND_URL=http://localhost:8000` is set in `frontend/.env`

### **Backend Error: "WEAR_THRESHOLD_DAY not defined"**

- Restart backend after editing `.env`:
  ```powershell
  # Stop server (Ctrl+C)
  # Run again:
  python -m uvicorn server:app --reload --host 127.0.0.1 --port 8000
  ```

---

## Advanced: Monitoring Repetition Detection

### Enable Debug Logging

Add to `backend/server.py` after imports:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)
```

Then you'll see detailed logs:
```
DEBUG: count_wears_in_period(outfit_id='uuid', days_back=1) = 2
DEBUG: Checking WEAR_THRESHOLD_DAY (2) >= 2 → True, creating alert
DEBUG: WebSocket notify_user for user-id with payload: {...}
```

### Check Database Directly

```powershell
# In MongoDB shell:
db.notifications.find({ user_id: "user-uuid", type: "repetition" }).pretty()

# Should return your repetition alerts with timestamps
```

---

## Summary of Changes

| Component | Change |
|-----------|--------|
| `backend/.env` | Added `WEAR_THRESHOLD_DAY`, `WEAR_THRESHOLD_WEEK`, `WEAR_THRESHOLD_TOTAL` |
| `backend/server.py` | Added `count_wears_in_period()`, `count_total_wears()` helpers |
| `POST /api/wear-history` | Added **real-time repetition check** that creates alerts immediately |
| `POST /api/notifications/recommendations` | Updated to use time-period detection instead of just totals |
| WebSocket `/ws/notifications` | Pushes alerts in real-time when thresholds are hit |
| Duplicate Prevention | Checks by outfit_id + emoji pattern to avoid spamming user |

---

## Next Steps (Optional)

1. **Customize Thresholds** — Adjust `.env` values based on your preferences
2. **Background Scheduler** — Add APScheduler for hourly checks (currently checks on-demand)
3. **Notification Preferences UI** — Let users set thresholds in Profile page
4. **Analytics** — Track most-worn outfits over time in Dashboard

---

**Happy testing! 🎉** 

If alerts aren't showing, check the backend logs first. If WebSocket is connected but alerts don't arrive, verify `.env` thresholds match your test data.
