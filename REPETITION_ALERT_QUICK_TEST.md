# Quick Test Reference - Repetition Alerts

## Fast Setup (5 minutes)

```bash
# Terminal 1: Backend
cd backend
python -m uvicorn server:app --reload --host 127.0.0.1 --port 8000

# Terminal 2: Frontend  
cd frontend
npm start

# Browser
Open http://localhost:3000
```

---

## Test Scenarios (Quick Copy-Paste)

### Scenario 1: Trigger 2x Alert ✓
1. Go to **Outfit History**
2. Log same outfit twice:
   - **Time 1:** Mar 9, 2:00 PM
   - **Time 2:** Mar 9, 3:00 PM ← Alert appears
3. Check **Notifications** → See "⚠️ Quick Repeat"

### Scenario 2: Trigger 3x Alert ✓
1. Continue Scenario 1
2. Log same outfit again:
   - **Time 3:** Mar 9, 4:00 PM ← New alert
3. Check **Notifications** → See "🔄 Heavy Repetition"

### Scenario 3: Trigger 4x Alert ✓
1. Continue Scenario 2
2. Log same outfit again:
   - **Time 4:** Mar 9, 5:00 PM ← Strongest alert
3. Check **Notifications** → See "🚨 Excessive Wear"

### Scenario 4: Day-Before Reminder ✓
1. Create outfit "Red Dress"
2. Log wear pattern:
   - Day 1: Mar 8, 10:00 AM
   - Day 2: Mar 9, 10:00 AM (consecutive)
   - Day 3: Mar 10, 10:00 AM (consecutive) ← Pattern detected
   - Day 4: Mar 11, 10:00 AM (log again) ← Reminder triggers
3. Check **Notifications** → See "📅 Day-Before Reminder"

---

## Expected Notification Properties

### Same-Day Alert
```json
{
  "type": "repetition",
  "subtype": "same_day",
  "message": "⚠️ Quick repeat! You've worn 'Outfit Name' 2x today...",
  "repetition_count": 2,
  "repetition_type": "same_day",
  "outfit_name": "Outfit Name"
}
```

### Day-Before Reminder
```json
{
  "type": "repetition",
  "subtype": "day_before_reminder",
  "message": "📅 Heads up! You often wear 'Outfit Name' on consecutive days...",
  "repetition_type": "day_before_reminder",
  "outfit_name": "Outfit Name"
}
```

---

## Visual Checklist

| Feature | Expected | ✓ |
|---------|----------|---|
| 2x Alert Title | ⚠️ Quick Repeat | [ ] |
| 3x Alert Title | 🔄 Heavy Repetition | [ ] |
| 4x Alert Title | 🚨 Excessive Wear | [ ] |
| Day-Before Title | 📅 Day-Before Reminder | [ ] |
| Same-Day Color | Orange → Red | [ ] |
| Day-Before Color | Indigo → Purple | [ ] |
| Repetition Badge | Shows "3x Today" | [ ] |
| Unread Badge | Shows "Unread" | [ ] |
| View Button | "View in Composer" link | [ ] |
| Message Text | Full alert message | [ ] |
| Timestamp | "hh:mm a" format | [ ] |

---

## WebSocket Verification

1. Open **DevTools** → **Network** → Filter by "WS"
2. Find `ws://127.0.0.1:8000/ws/notifications`
3. Click it → Go to **Messages** tab
4. Log outfit wear in another tab
5. You should see JSON message appear in Messages tab

**Example Message:**
```json
{
  "type": "notification",
  "notification": {
    "type": "repetition",
    "message": "⚠️ Quick repeat! You've worn 'Blue Shirt' 2x today...",
    "repetition_count": 2
  }
}
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| No notification appears | Check backend logs for errors |
| WebSocket shows disconnected | Verify backend URL in frontend |
| Notification shows wrong outfit | Check outfit_id in wear log |
| Icon is wrong | Refresh browser (cache issue) |
| Color is wrong | Check `getColor()` in NotificationsPage |
| Badge doesn't show | Verify `repetition_count` in notification |
| Day-before never triggers | Need 2+ consecutive day instances in history |

---

## Key Line Numbers (Quick Reference)

### Backend (server.py)
- **Create wear log:** Line 818
- **Same-day detection:** Line 843-883
- **Day-before logic:** Line 885-934
- **Multi-level alerts:** Line 851-883

### Frontend (NotificationsPage.js)
- **Icon logic:** Line 113-131
- **Color logic:** Line 133-157
- **Label logic:** Line 159-171
- **Notification render (Today):** Line 217-290
- **Notification render (This Week):** Line 305-371
- **Notification render (Older):** Line 386-452

---

## Database Query Cheat Sheet

```javascript
// See all repetition alerts for user
db.notifications.find({
  "type": "repetition",
  "user_id": "your-user-uuid"
}).sort({ "created_at": -1 })

// See today's wear logs for specific outfit
db.wear_history.find({
  "user_id": "your-user-uuid",
  "outfit_id": "outfit-uuid",
  "worn_date": {
    "$gte": ISODate("2025-03-09T00:00:00Z"),
    "$lt": ISODate("2025-03-10T00:00:00Z")
  }
})

// Count alerts by type
db.notifications.aggregate([
  { "$match": { "user_id": "your-user-uuid" } },
  { "$group": { "_id": "$subtype", "count": { "$sum": 1 } } }
])
```

---

## Alert Severity Levels

| Level | Trigger | Icon | Color | Message |
|-------|---------|------|-------|---------|
| 1 | 2x same day | ⚠️ | Orange | Quick repeat! |
| 2 | 3x same day | 🔄 | Orange-Red | Heavy repetition! |
| 3 | 4+ same day | 🚨 | Red | Excessive wear! |
| Pattern | Consecutive days | 📅 | Purple | Day-Before Reminder |

---

## Success Criteria

✅ All tests pass if:
1. Alerts trigger at correct thresholds (2x, 3x, 4x)
2. Icons display correctly (AlertCircle, Calendar)
3. Colors show properly (Orange-Red, Purple)
4. Badges show wear count ("2x Today", "3x Today")
5. Day-before reminder appears with pattern detection
6. WebSocket messages appear in DevTools
7. Notifications persist after refresh
8. Can navigate to Composer from notification
9. Can mark as read
10. No errors in backend console

---

## Time Estimates

| Task | Time |
|------|------|
| Setup & start servers | 2 min |
| Test 2x alert | 2 min |
| Test 3x alert | 2 min |
| Test 4x alert | 2 min |
| Test day-before reminder | 5 min |
| Verify WebSocket | 2 min |
| Check frontend display | 2 min |
| **TOTAL** | **~17 min** |

---

## Debugging Tips

1. **Check Backend Logs:**
   - Look for "REAL-TIME REPETITION CHECK"
   - Look for notification creation messages

2. **Check Frontend Console:**
   - Look for JavaScript errors
   - Check if notifications are being received

3. **Check Network Tab:**
   - Verify WebSocket is connected
   - Check POST /wear-history response
   - Check GET /notifications response

4. **Check Database:**
   - Verify notifications collection has new records
   - Check repetition_count and subtype fields

5. **Clear Cache If Needed:**
   - Hard refresh: Ctrl+Shift+R
   - Or clear browser cache

---

## Contact Points

- **Backend Bug:** Check `server.py` line 818-934
- **Frontend Bug:** Check `NotificationsPage.js` line 1-472
- **Icon/Color Issue:** Check `getIcon()`, `getColor()`, `getRepetitionLabel()` functions
- **DB Issue:** Check `notifications` collection schema
- **WebSocket Issue:** Check `notify_user()` function (line 37)

---

## Post-Test Checklist

- [ ] Tested 2x alert
- [ ] Tested 3x alert  
- [ ] Tested 4x alert
- [ ] Tested day-before reminder
- [ ] Verified WebSocket messages
- [ ] Checked frontend icons/colors
- [ ] Verified database records
- [ ] Cleared browser cache
- [ ] No errors in console
- [ ] Documentation updated

