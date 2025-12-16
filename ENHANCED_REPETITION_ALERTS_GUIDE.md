# Enhanced Repetition Alerts - Complete Feature Guide

## Overview

Your LumeCloset system now includes **advanced repetition detection** with two key features:

### 1. **Multi-Level Repetition Alerts** 🔄
When you log the same outfit multiple times in a single day, the system creates smart alerts:
- **2x in same day**: ⚠️ "Quick repeat!" - Light reminder
- **3x in same day**: 🔄 "Heavy repetition!" - Moderate warning
- **4+ in same day**: 🚨 "Excessive wear!" - Strong alert

### 2. **Day-Before Reminders** 📅
If you have a habit of wearing the same outfit on consecutive days (pattern detection), you'll get a reminder the next day saying:
- "You often wear this outfit on consecutive days. You might wear it again tomorrow - prepare alternatives!"

---

## How It Works

### Repetition Alert Flow

```
User logs outfit at 2:00 PM
    ↓
POST /api/wear-history
    ↓
Backend checks today's wear count
    ↓
If 2+ times:
  ✓ Create "Quick repeat" alert
  ✓ Show in Notifications (red badge)
    ↓
If 3+ times:
  ✓ Create "Heavy repetition" alert  
  ✓ Replace previous alert
    ↓
If 4+ times:
  ✓ Create "Excessive wear" alert
  ✓ Replace previous alerts
    ↓
WebSocket sends notification → Frontend badge updates → User sees alert
```

### Day-Before Reminder Flow

```
User logs outfit wearing
    ↓
Backend analyzes wear history
    ↓
Check: Has this outfit been worn on consecutive days 2+ times?
    ↓
If YES:
  ✓ Create "Day-Before Reminder" notification
  ✓ Shows calendar icon (📅)
  ✓ Scheduled for tomorrow
    ↓
Notification appears in Notifications page
User can prepare alternatives for tomorrow
```

---

## Features Breakdown

### Multi-Level Alerts

Each alert level has:
- **Unique Icon/Color**: Easily distinguish alert severity
- **Custom Message**: Different messaging for each threshold
- **Outfit Details**: Shows which outfit and wear count
- **Action Button**: Quick link to Outfit Composer

### Day-Before Reminder

- **📅 Calendar Icon**: Distinct from same-day alerts
- **Indigo/Purple Color**: Visually different from orange/red repetition alerts
- **Pattern Detection**: Based on your actual wear history
- **Future-Focused**: Helps you plan ahead

---

## Testing Checklist

### Setup
- [ ] Backend running at `http://127.0.0.1:8000`
- [ ] Frontend running at `http://localhost:3000`
- [ ] Logged into your account
- [ ] DevTools Network tab open (filter by WS for WebSocket)

### Test 1: Quick Repeat Alert (2x)

**Steps:**
1. Go to **Outfit History**
2. Create an outfit (e.g., "Blue Shirt + Black Jeans")
3. Log the outfit as worn:
   - Time 1: March 9, 2:00 PM
   - Time 2: March 9, 3:00 PM ← Alert triggers here

**Expected Results:**
- ✓ Notification badge increments
- ✓ Click **Notifications**
- ✓ See: **⚠️ Quick Repeat** with message
- ✓ Red badge showing "2x Today"
- ✓ Unread indicator on notification
- ✓ "View in Composer" button visible

### Test 2: Heavy Repetition Alert (3x)

**Steps:**
1. Continue from Test 1
2. Log a 3rd wear at March 9, 4:00 PM

**Expected Results:**
- ✓ Notification badge increments again
- ✓ New notification: **🔄 Heavy Repetition**
- ✓ Red badge showing "3x Today"
- ✓ Message mentions outfit worn 3x today
- ✓ Previous "Quick repeat" alert replaced (not duplicated)

### Test 3: Excessive Wear Alert (4+)

**Steps:**
1. Continue from Test 2
2. Log a 4th wear at March 9, 5:00 PM

**Expected Results:**
- ✓ Notification badge increments again
- ✓ New notification: **🚨 Excessive Wear**
- ✓ Red badge showing "4x Today"
- ✓ Message emphasizes unusual repetition
- ✓ Alert color = orange to red gradient (most intense)

### Test 4: Day-Before Reminder

**Steps:**
1. Create/log outfit "Red Dress" worn:
   - March 8, 10:00 AM
   - March 9, 10:00 AM (consecutive day 1)
2. Log the same outfit again:
   - March 10, 10:00 AM (consecutive day 2)
3. Log again:
   - March 11, 10:00 AM (consecutive day 3) ← Day-before reminder triggers

**Expected Results:**
- ✓ New notification appears: **📅 Day-Before Reminder**
- ✓ Uses **Calendar icon** (different from alert circle)
- ✓ **Indigo/Purple color** (not orange/red)
- ✓ Message: "You often wear this on consecutive days..."
- ✓ Suggests preparing alternatives

### Test 5: Real-Time WebSocket Push

**Steps:**
1. Open DevTools → Network → filter by "WS"
2. Click on WebSocket connection
3. Go to **Messages** tab
4. Log outfit wear in another tab
5. Watch the Messages tab

**Expected to See:**
```json
{
  "type": "notification",
  "notification": {
    "id": "uuid-xxx",
    "type": "repetition",
    "subtype": "same_day",
    "message": "⚠️ Quick repeat! You've worn '...' 2x today...",
    "outfit_id": "outfit-uuid",
    "outfit_name": "Blue Shirt",
    "repetition_count": 2,
    "repetition_type": "same_day",
    "is_read": false,
    "created_at": "2025-03-09T15:00:00Z"
  }
}
```

Or for day-before:
```json
{
  "type": "notification",
  "notification": {
    "id": "uuid-yyy",
    "type": "repetition",
    "subtype": "day_before_reminder",
    "message": "📅 Heads up! You often wear '...' on consecutive days...",
    "outfit_id": "outfit-uuid",
    "repetition_type": "day_before_reminder",
    "scheduled_for": "2025-03-12T00:00:00Z"
  }
}
```

---

## Notification Details

### Notification Object Properties

**Same-Day Repetition:**
- `type`: "repetition"
- `subtype`: "same_day"
- `repetition_count`: Number worn today (2, 3, 4+)
- `repetition_type`: "same_day"
- `outfit_name`: Name of outfit
- `message`: Human-readable alert

**Day-Before Reminder:**
- `type`: "repetition"
- `subtype`: "day_before_reminder"
- `repetition_type`: "day_before_reminder"
- `scheduled_for`: Tomorrow's date
- `message`: Pattern-based reminder

### Frontend Display

**In Notifications Page:**
- Same-day: Orange/red border, orange icon
- Day-before: Purple border, calendar icon
- Both: Show repetition count badge (e.g., "3x Today")
- Both: Include "View in Composer" button
- Both: Support marking as read

---

## Database Schema

### notifications collection

```javascript
{
  "_id": ObjectId,
  "id": "uuid-xxx",
  "user_id": "user-uuid",
  "type": "repetition",
  "subtype": "same_day" | "day_before_reminder",
  "message": "Alert message text",
  "outfit_id": "outfit-uuid",
  "outfit_name": "Outfit Name",
  "repetition_count": 2,  // For same-day
  "repetition_type": "same_day" | "day_before_reminder",
  "scheduled_for": "2025-03-12T00:00:00Z",  // For day-before
  "action_url": "/composer",
  "is_read": false,
  "created_at": "2025-03-09T15:00:00Z"
}
```

---

## Troubleshooting

### Issue: No alerts appearing

**Check:**
1. Backend logs - look for errors in `create_wear_log`
2. WebSocket connection - should show as connected in DevTools
3. Database - run: 
   ```
   db.notifications.find({ user_id: "your-user-id" })
   ```
   Should show recent notifications

### Issue: Duplicate alerts for same count

**Solution:** This shouldn't happen due to deduplication logic. If it does:
1. Check `created_at` timestamps - alerts at different times are separate
2. Each wear count level (2x, 3x, 4x) creates separate notifications

### Issue: Day-before reminder not appearing

**Check:**
1. Need 2+ consecutive day wears in history
2. Pattern detection requires at least 2 instances of consecutive-day wearing
3. Check console for JavaScript errors

---

## Configuration

To customize thresholds, edit `backend/.env`:

```dotenv
# Alert trigger thresholds (these are hardcoded but can be parameterized)
# Currently: 2x, 3x, 4x for same-day alerts
# Day-before: 2+ instances of consecutive-day wearing

# Optional: Add these in future for user preferences
REPETITION_THRESHOLD_2X=2
REPETITION_THRESHOLD_3X=3
REPETITION_THRESHOLD_4X=4
CONSECUTIVE_DAY_PATTERN_THRESHOLD=2
```

---

## Frontend Icons & Colors

| Alert Type | Icon | Color | Use Case |
|-----------|------|-------|----------|
| Quick Repeat (2x) | AlertCircle | Orange→Red | First alert |
| Heavy Repetition (3x) | AlertCircle | Orange→Red | Escalation |
| Excessive Wear (4+) | AlertCircle | Orange→Red | Strongest warning |
| Day-Before Reminder | Calendar | Indigo→Purple | Pattern-based future alert |

---

## API Endpoints Involved

### POST /api/wear-history
- **Triggers:** Repetition detection logic
- **Sends:** WebSocket notifications in real-time
- **Creates:** Notification records for alerts

### GET /api/notifications
- **Returns:** All notifications for current user
- **Includes:** Both same-day and day-before alerts
- **Sorted:** By created_at descending (newest first)

### PUT /api/notifications/{notif_id}/read
- **Marks:** Notification as read
- **Updates:** is_read flag

---

## Next Steps / Future Enhancements

1. **User Settings:**
   - Allow customization of alert thresholds
   - Enable/disable specific alert types

2. **Pattern Analysis:**
   - More sophisticated wear pattern detection
   - Weekly/monthly trends

3. **Smart Suggestions:**
   - When alert triggers, suggest similar outfits
   - Time-based recommendations

4. **Export/Analytics:**
   - Export wear history with alerts
   - Analyze your wear patterns over time

---

## Tips for Users

✅ **Use these alerts to:**
- Identify favorite outfits (high-wear items)
- Plan outfit variety
- Avoid wardrobe fatigue
- Prepare alternatives in advance

🚀 **Best Practices:**
- Check Notifications regularly
- Act on day-before reminders to prep variety
- Use "View in Composer" to quickly access outfit
- Mark alerts as read once you've taken action

---

## Support

For issues or questions:
1. Check DevTools Network tab (WebSocket connection)
2. Look at backend console for errors
3. Verify notification records in MongoDB
4. Check created_at timestamps to ensure alerts are generated

