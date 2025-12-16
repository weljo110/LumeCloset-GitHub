# LumeCloset - Registration Testing Guide

## ✅ Registration System - WORKING

### Quick Test Steps

#### 1. Access the Application
```
URL: http://localhost:3000
```

#### 2. Complete Registration Flow

**Step 1: Landing Page**
- You should see: "LumeCloset" with "Get Started" button
- Click: **"Get Started"** or **"Sign Up"**

**Step 2: Registration Form**
Fill in the following:

```
Full Name:      Your Name
Email:          youremail@example.com
Password:       minimum 6 characters
Confirm Pass:   same as password
```

**Step 3: Gender Selection (NEW DESIGN)**
- Two large cards with checkboxes
- Click one: Male (👨) or Female (👩)
- Selected card shows: ✓ checkmark and colored border

**Step 4: Style Preferences (OPTIONAL)**
- Grid of checkboxes: Casual, Formal, Sporty, Party, Business, Street Style
- Check any styles you like
- Or type custom in text box and press Enter

**Step 5: Occasion Preferences (OPTIONAL)**
- Grid of checkboxes: Work, Date, Gym, Interview, Casual Outing
- Check occasions you dress for
- Or type custom and press Enter

**Step 6: Color Preferences (OPTIONAL)**
- Grid of checkboxes: Black, White, Blue, Red, Green, etc.
- Check your favorite colors
- Or type custom and press Enter

**Step 7: Submit**
- Click: **"Create Account"**
- Wait for: Loading state ("Creating Account...")

**Expected Result:**
```
✓ Green toast: "Registration successful!"
✓ Auto-redirect to Dashboard
✓ You're logged in!
```

---

## Backend API Tests

### Test 1: Registration API
```bash
curl -X POST "http://localhost:8001/api/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Test User",
    "email": "test@example.com",
    "password": "password123",
    "sex": "male",
    "preferred_styles": ["Casual", "Sporty"],
    "preferred_occasions": ["Gym", "Work"],
    "favorite_colors": ["Blue", "Black"]
  }'
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGc...",
  "token_type": "bearer",
  "user": {
    "id": "uuid",
    "full_name": "Test User",
    "email": "test@example.com",
    "preferences": {
      "sex": "male",
      "modelPath": "/models/Male_Base_Model.glb",
      "preferred_styles": ["Casual", "Sporty"],
      "preferred_occasions": ["Gym", "Work"],
      "favorite_colors": ["Blue", "Black"]
    }
  }
}
```

### Test 2: Login API
```bash
curl -X POST "http://localhost:8001/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "remember_me": true
  }'
```

**Expected Response:**
```json
{
  "access_token": "eyJhbGc...",
  "token_type": "bearer",
  "user": {
    "id": "uuid",
    "full_name": "Test User",
    "email": "test@example.com",
    "preferences": { ... },
    "created_at": "2025-12-07T...",
    "last_login": "2025-12-07T..."
  }
}
```

---

## Troubleshooting

### Issue: "Registration failed" toast

**Check 1: Backend Running**
```bash
sudo supervisorctl status backend
# Should show: RUNNING
```

**Check 2: Backend Logs**
```bash
tail -50 /var/log/supervisor/backend.err.log
```

**Check 3: MongoDB Running**
```bash
mongosh --eval "db.version()"
# Should show MongoDB version
```

### Issue: Can't access http://localhost:3000

**Check Frontend Status**
```bash
sudo supervisorctl status frontend
# Should show: RUNNING
```

**Check Frontend Logs**
```bash
tail -50 /var/log/supervisor/frontend.out.log
```

### Issue: Preferences not saving

**Verify Database Entry**
```bash
mongosh lumecloset --eval "db.users.findOne({email: 'your@email.com'}, {password_hash: 0})"
```

**Should show:**
- preferred_styles: [...]
- preferred_occasions: [...]
- favorite_colors: [...]

---

## Success Indicators

### ✅ Registration Successful When:

1. **Toast Message**: Green "Registration successful!" appears
2. **Auto-Login**: Immediately redirected to /dashboard
3. **Dashboard Loads**: Shows stats, recommendations, quick actions
4. **User Data**: Profile shows your name and email
5. **Preferences Work**: Recommendations show ⭐ for your preferred styles

### ✅ Database Verification

```bash
# Count users
mongosh lumecloset --eval "db.users.countDocuments({})"

# View latest user
mongosh lumecloset --eval "db.users.find({}, {password_hash: 0, _id: 0}).sort({created_at: -1}).limit(1)"
```

---

## Common Test Scenarios

### Scenario 1: New User with Full Preferences
```
1. Register with all preferences selected
2. Login to Dashboard
3. Check recommendations
4. Verify ⭐ stars appear on preferred style outfits
```

### Scenario 2: New User with No Preferences
```
1. Register without checking any preferences
2. Login to Dashboard
3. Recommendations still work (uses all categories)
4. Can add preferences later in Profile
```

### Scenario 3: Duplicate Email
```
1. Try registering with existing email
2. Expected: Error toast "Email already registered"
```

### Scenario 4: Weak Password
```
1. Try password with less than 6 characters
2. Expected: Error toast "Password must be at least 6 characters"
```

### Scenario 5: Password Mismatch
```
1. Password: "password123"
2. Confirm: "password456"
3. Expected: Error toast "Passwords do not match"
```

---

## Frontend Test Checklist

- [ ] Landing page loads
- [ ] "Get Started" button works
- [ ] Registration form displays correctly
- [ ] Gender checkboxes work (Male/Female)
- [ ] Style checkboxes work
- [ ] Occasion checkboxes work
- [ ] Color checkboxes work
- [ ] Custom input works (press Enter to add)
- [ ] Form validation works (email, password length)
- [ ] Submit button shows loading state
- [ ] Success toast appears
- [ ] Auto-redirect to dashboard works
- [ ] User is logged in after registration

---

## Backend Test Checklist

- [ ] Registration endpoint accepts requests
- [ ] User created in MongoDB
- [ ] Password is hashed (bcrypt)
- [ ] Preferences saved correctly
- [ ] JWT token generated
- [ ] created_at timestamp set
- [ ] updated_at timestamp set
- [ ] User can login after registration
- [ ] last_login updates on login
- [ ] Token expires after configured time

---

## Performance Checks

### Registration Speed
- Should complete in: **< 2 seconds**
- Database insert: **< 100ms**
- Password hashing: **< 500ms**

### User Experience
- Form validation: **Instant**
- Submit feedback: **Immediate loading state**
- Toast message: **Appears within 1 second**
- Redirect: **Smooth transition**

---

## Security Verification

### ✅ Password Security
```bash
# Verify password is hashed (not plaintext)
mongosh lumecloset --eval "db.users.findOne({email: 'test@example.com'}, {password_hash: 1})"

# Should show: $2b$12$... (bcrypt hash)
# Should NOT show: plaintext password
```

### ✅ Token Security
- JWT includes expiration (exp claim)
- Secret key stored in environment variable
- Token includes only user ID, no sensitive data

---

## Known Working State

**As of December 7, 2025:**

✅ **Backend Status:** RUNNING (port 8001)
✅ **Frontend Status:** RUNNING (port 3000)
✅ **MongoDB Status:** Active
✅ **Registration API:** Working
✅ **Login API:** Working
✅ **Preferences:** Saving correctly
✅ **Timestamps:** Tracking properly
✅ **Toast Messages:** Displaying
✅ **Navigation:** Functioning

**Test User Created Successfully:**
- Email: newuser@test.com
- Password: testpass123
- Preferences: Casual, Sporty, Gym, Blue
- Status: ✅ Registered and can login

---

## Quick Verification Command

```bash
# Run this to check system status
cd /app && echo "=== System Status ===" && \
sudo supervisorctl status backend frontend && \
echo -e "\n=== User Count ===" && \
mongosh lumecloset --quiet --eval "print('Users:', db.users.countDocuments({}))" && \
echo -e "\n=== Latest Registration ===" && \
mongosh lumecloset --quiet --eval "var u = db.users.findOne({}, {email:1, full_name:1, created_at:1, _id:0}, {sort:{created_at:-1}}); if(u) print('Latest:', u.full_name, '-', u.email); else print('No users yet');"
```

---

**Registration system is fully functional and tested! ✅**

**Start testing at: http://localhost:3000**
