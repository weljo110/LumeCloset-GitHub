# LumeCloset - Complete Feature Documentation

## Table of Contents
1. [Overview](#overview)
2. [System Requirements](#system-requirements)
3. [Installation Guide](#installation-guide)
4. [Features](#features)
5. [API Reference](#api-reference)
6. [Database Schema](#database-schema)
7. [Troubleshooting](#troubleshooting)

---

## Overview

**LumeCloset** is a 100% offline-capable digital wardrobe management system featuring:
- 3D visualization of clothing items on a mannequin
- Drag-and-drop outfit composition
- Wear history tracking with calendar view
- Smart notifications for outfit repetition and underutilized items
- Gender-specific mannequin models (Male/Female)

**Tech Stack:**
- **Frontend:** React 18, Tailwind CSS, Three.js (React Three Fiber), @dnd-kit
- **Backend:** FastAPI (Python), Motor (async MongoDB driver)
- **Database:** MongoDB (local)
- **3D Rendering:** GLB/GLTF models with Three.js

---

## System Requirements

### Minimum Requirements
- **OS:** Windows 10/11, macOS 10.15+, Linux
- **RAM:** 4GB (8GB recommended)
- **Storage:** 500MB for app + space for 3D models
- **Browser:** Chrome/Firefox/Edge (with WebGL support)

### Software Dependencies
- **Node.js:** v18.x or higher
- **Python:** 3.9 - 3.11
- **MongoDB:** 6.0+ (Community Edition)
- **Git:** (optional, for cloning)

---

## Installation Guide

### Step 1: Install MongoDB
1. Download MongoDB Community Server from https://www.mongodb.com/try/download/community
2. Install with default settings
3. Start MongoDB service:
   - Windows: `net start MongoDB` or via Services
   - macOS/Linux: `sudo systemctl start mongod`

### Step 2: Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env if needed (default settings work for local use)

# Run backend
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Step 3: Frontend Setup
```bash
cd frontend

# Install dependencies
yarn install

# Configure environment for local use
# Edit .env file:
REACT_APP_BACKEND_URL=http://localhost:8001

# Run frontend
yarn start
```

### Step 4: Access the Application
Open browser to: **http://localhost:3000**

---

## Features

### 1. User Authentication

**Registration:**
- Full name, email, password
- Gender selection (determines mannequin model)
- Passwords are hashed with bcrypt

**Login:**
- Email + password authentication
- JWT tokens for session management
- "Remember me" option (7-day token)

**Profile Management:**
- Update display name
- Change password
- Switch mannequin model (Male/Female)
- Configure notification preferences

---

### 2. Digital Closet

**Upload Clothing:**
- Drag-and-drop or file picker
- Supports GLB/GLTF 3D model files
- Auto-generates 2D thumbnail from 3D model
- Metadata fields: name, category (upper/lower), color, brand, style, season, occasion, custom tags

**Manage Items:**
- View all items in horizontal scrolling sections by category
- Search by name, brand, or tags
- Filter by category, color, season
- Sort by date added or name
- Edit item metadata
- Delete items (with confirmation)

**Item Categories:**
- **Upper:** Shirts, jackets, tops, etc.
- **Lower:** Pants, skirts, shorts, etc.

---

### 3. Outfit Composer (3D Visualization)

**3D Preview:**
- Full 360° view of mannequin
- Orbit controls (drag to rotate, scroll to zoom)
- Gender-specific mannequin based on user preference
- Real-time clothing preview on mannequin

**Drag-and-Drop:**
- Drag items from wardrobe panel onto mannequin
- Automatic attachment to correct body zone
- Visual feedback during drag operation

**Outfit Management:**
- Save outfits with name and occasion
- Load saved outfits
- Delete saved outfits
- Clear all items from mannequin
- Undo last action

**Customization:**
- Auto-rotate toggle
- Background color picker
- Upper/Lower category filters

---

### 4. Outfit History

**Wear Logging:**
- Log past wear dates ("I wore this outfit on...")
- Schedule future outfits ("I'll wear this on...")
- Add optional notes to logs

**Calendar View:**
- Visual calendar with highlighted dates
- Click date to see outfits worn/planned
- Color indicators for logged dates

**List View:**
- Separate sections for past and scheduled logs
- Edit or delete any log entry
- Chronological sorting

---

### 5. Smart Notifications

**Notification Types:**

1. **Repetition Alerts:**
   - Weekly: "You've worn [Outfit] X times this week"
   - Monthly: "You've worn [Outfit] X times this month"
   - Customizable thresholds in Profile settings

2. **Underutilized Items:**
   - "Your [Item] hasn't been worn in X days"
   - Default: 30 days, customizable

3. **Outfit Recommendations:**
   - Suggests items that pair well together
   - Based on unused items and wear history

**Notification Features:**
- Real-time badge count in sidebar
- Grouped by Today/This Week/Older
- Filter by notification type
- Mark as read (individual or all)
- Manual refresh button

**How Notifications Work (Rule-Based Algorithm):**
1. System analyzes wear history data
2. Compares against user-defined thresholds
3. Generates notifications without external AI/API
4. All processing happens locally

---

### 6. Dashboard

**Statistics Display:**
- Total items count
- Upper items count
- Lower items count
- Saved outfits count
- Worn this month count
- Unread notifications count

**Quick Actions:**
- Add new item (→ Digital Closet)
- Create outfit (→ Outfit Composer)
- View notifications (→ Notifications)

**Most Worn Outfit:**
- Shows outfit with highest wear count

---

### 7. Profile Settings

**Account Information:**
- View/edit display name
- View email (read-only)
- View account creation date

**Security:**
- Change password with current password verification

**Preferences:**
- Switch mannequin model (Male/Female)
- Warning about potential visual changes to saved outfits

**Notification Settings:**
- Weekly repetition threshold (1-7)
- Monthly repetition threshold (1-30)
- Underutilized days threshold (7-365)
- Enable/disable smart recommendations

---

## API Reference

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create new account |
| POST | `/api/auth/login` | Login and get token |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |

### Clothing Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/clothing/upload` | Upload new item (multipart) |
| GET | `/api/clothing` | Get all items |
| PUT | `/api/clothing/{id}` | Update item |
| DELETE | `/api/clothing/{id}` | Delete item |

### Outfit Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/outfits` | Create outfit |
| GET | `/api/outfits` | Get all outfits |
| GET | `/api/outfits/{id}` | Get single outfit |
| PUT | `/api/outfits/{id}` | Update outfit |
| DELETE | `/api/outfits/{id}` | Delete outfit |

### Wear History Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/wear-history` | Create wear log |
| GET | `/api/wear-history` | Get all logs |
| PUT | `/api/wear-history/{id}` | Update log |
| DELETE | `/api/wear-history/{id}` | Delete log |

### Notification Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | Get all notifications |
| GET | `/api/notifications/count` | Get unread count |
| PUT | `/api/notifications/{id}/read` | Mark as read |
| PUT | `/api/notifications/mark-all-read` | Mark all as read |
| POST | `/api/notifications/generate` | Generate new notifications |

### Dashboard Endpoint

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/stats` | Get all statistics |

---

## Database Schema

### Users Collection
```javascript
{
  id: "uuid",
  full_name: "string",
  email: "string",
  password_hash: "string",
  created_at: "datetime",
  preferences: {
    sex: "male|female",
    modelPath: "/models/Male_Base_Model.glb",
    notifications: {
      repetition_weekly: 2,
      repetition_monthly: 3,
      underutilized_days: 30,
      enable_recommendations: true
    }
  }
}
```

### Clothing Items Collection
```javascript
{
  id: "uuid",
  user_id: "uuid",
  name: "string",
  category: "upper|lower",
  thumbnailUrl: "/api/uploads/thumbnails/...",
  modelUrl: "/api/uploads/models/...",
  color: "string",
  brand: "string",
  style: "string",
  season: "string",
  occasion: "string",
  custom_tags: ["array", "of", "strings"],
  created_at: "datetime",
  last_worn: "datetime|null"
}
```

### Outfits Collection
```javascript
{
  id: "uuid",
  user_id: "uuid",
  name: "string",
  occasion: "string|null",
  upper_item_id: "uuid|null",
  lower_item_id: "uuid|null",
  created_at: "datetime"
}
```

### Wear History Collection
```javascript
{
  id: "uuid",
  user_id: "uuid",
  outfit_id: "uuid",
  worn_date: "datetime|null",
  scheduled_date: "datetime|null",
  notes: "string|null",
  created_at: "datetime"
}
```

### Notifications Collection
```javascript
{
  id: "uuid",
  user_id: "uuid",
  type: "repetition|underutilized|recommendation",
  message: "string",
  is_read: false,
  related_item_id: "uuid|null",
  related_outfit_id: "uuid|null",
  created_at: "datetime"
}
```

---

## Troubleshooting

### Common Issues

**1. "Cannot connect to MongoDB"**
- Ensure MongoDB service is running
- Check MONGO_URL in backend/.env
- Default: `mongodb://localhost:27017`

**2. "3D model not loading"**
- Check browser WebGL support (chrome://gpu)
- Ensure GLB file is valid
- Check browser console for errors

**3. "CORS errors"**
- Verify CORS_ORIGINS in backend/.env includes frontend URL
- For local development: `CORS_ORIGINS="*"`

**4. "Images/Models not displaying"**
- Ensure uploads folder exists: `backend/uploads/`
- Check file permissions
- Verify REACT_APP_BACKEND_URL matches backend URL

**5. "Login not persisting"**
- Clear browser localStorage
- Check if JWT token is being stored
- Verify ACCESS_TOKEN_EXPIRE_DAYS setting

---

## Offline Verification

To verify 100% offline operation:

1. Start MongoDB, backend, and frontend
2. Disconnect from internet
3. Refresh the application
4. All features should work normally:
   - Authentication ✓
   - CRUD operations ✓
   - 3D visualization ✓
   - Notifications ✓

The application requires no external API calls after initial setup.

---

## File Structure

```
/app/
├── backend/
│   ├── .env                 # Environment configuration
│   ├── .env.example         # Example env file
│   ├── requirements.txt     # Python dependencies
│   ├── server.py           # Main FastAPI application
│   └── uploads/            # Uploaded files storage
│       ├── models/         # 3D GLB files
│       └── thumbnails/     # Generated thumbnails
│
├── frontend/
│   ├── .env                # Frontend configuration
│   ├── package.json        # Node dependencies
│   └── src/
│       ├── components/     # Reusable React components
│       ├── context/        # React contexts (Auth, Sidebar, Notifications)
│       ├── pages/          # Page components
│       ├── utils/          # API utilities
│       └── App.js          # Main app with routing
│
└── Documentation files...
```

---

*Last Updated: December 2025*
*Version: 1.0.0*
