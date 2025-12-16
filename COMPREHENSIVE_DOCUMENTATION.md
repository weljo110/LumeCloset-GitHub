# LumeCloset - Comprehensive Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture & Design](#architecture--design)
3. [Offline Setup Guide](#offline-setup-guide)
4. [Feature Documentation](#feature-documentation)
5. [API Reference](#api-reference)
6. [Database Schema](#database-schema)
7. [Technical References](#technical-references)

---

## Project Overview

**LumeCloset** is a 100% local, offline-capable digital wardrobe management system built with modern web technologies. The application enables users to manage their clothing inventory in 3D, create outfits, track wear history, and receive intelligent recommendations—all without requiring an internet connection after initial setup.

### Core Technologies
- **Backend**: FastAPI (Python 3.11+)
- **Frontend**: React 18 with React Router v6
- **Database**: MongoDB (Local instance)
- **3D Rendering**: Three.js + React Three Fiber
- **Styling**: Tailwind CSS
- **State Management**: React Context API

### Key Features
1. **User Authentication** - Secure local registration and login
2. **3D Digital Closet** - Upload and manage GLB/GLTF 3D clothing models
3. **Outfit Composer** - Drag-and-drop interface with 3D mannequin
4. **Wear History Tracking** - Calendar-based outfit logging
5. **Smart Recommendations** - Rule-based suggestion system
6. **Real-time Notifications** - Intelligent alerts for outfit repetition and underutilization
7. **Shared Library** - Community-contributed clothing collection
8. **Advanced Filtering** - Multi-category search and filter system

---

## Architecture & Design

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     LumeCloset Application                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐         ┌──────────────┐                 │
│  │   Frontend   │◄───────►│   Backend    │                 │
│  │  React App   │  HTTP   │  FastAPI     │                 │
│  │  Port 3000   │         │  Port 8001   │                 │
│  └──────────────┘         └──────┬───────┘                 │
│                                    │                         │
│                                    ▼                         │
│                           ┌────────────────┐                │
│                           │    MongoDB     │                │
│                           │  Local DB      │                │
│                           │  Port 27017    │                │
│                           └────────────────┘                │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │          Local File Storage                          │  │
│  │  - /uploads/models/      (GLB files)                │  │
│  │  - /uploads/thumbnails/  (Preview images)           │  │
│  │  - /uploads/library/     (Shared collection)        │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User Authentication Flow**:
   ```
   User Input → Frontend → Backend API → MongoDB
   ← JWT Token ← FastAPI ← User Validation
   ```

2. **File Upload Flow**:
   ```
   GLB File + Thumbnail → Frontend FormData
   → Backend API → File System Storage
   → MongoDB Metadata → Response to Frontend
   ```

3. **Recommendation System Flow**:
   ```
   Wear History → Algorithm Processing
   → Rule-Based Matching → Notification Generation
   → Real-time Display
   ```

### Design Principles

1. **Offline-First**: All operations work without internet after setup
2. **Local Storage**: Files and data stored on user's machine
3. **Zero External Dependencies**: No cloud services, CDNs, or external APIs
4. **Privacy-Focused**: All user data remains local
5. **Rule-Based Intelligence**: Deterministic recommendations without AI/ML

---

## Offline Setup Guide

### Prerequisites

#### Windows Setup
- **Python**: 3.11 or higher
- **Node.js**: 18.x or higher
- **MongoDB**: Community Server 7.0+
- **Git**: Latest version
- **VS Code**: Recommended IDE

#### macOS/Linux Setup
Same as Windows, but use native package managers:
- macOS: `brew install python node mongodb-community`
- Linux: `apt install python3 nodejs mongodb` or equivalent

### Step-by-Step Installation

#### 1. Install MongoDB

**Windows:**
```powershell
# Download MongoDB Community Server from mongodb.com
# Install to: C:\Program Files\MongoDB\Server\7.0

# Start MongoDB Service
net start MongoDB
```

**macOS:**
```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

**Linux:**
```bash
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

#### 2. Clone/Extract Project

```bash
# If you have the project as ZIP, extract to a folder
# Or clone from repository
cd /path/to/your/projects
mkdir LumeCloset && cd LumeCloset
```

#### 3. Backend Setup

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
# Edit .env file and update MONGO_URL if needed
# Default: mongodb://localhost:27017/lumecloset
```

#### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install
# or
yarn install

# Configure environment
cp .env.example .env
# Edit .env file
# REACT_APP_BACKEND_URL=http://localhost:8001
```

#### 5. Database Initialization

```bash
cd backend
python seed_library.py  # Populates library with 25 sample items
```

#### 6. Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
# Activate venv if not already active
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
# or
yarn start
```

**Access Application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8001
- API Docs: http://localhost:8001/docs

---

## Feature Documentation

### 1. User Authentication

**Description**: Secure local user management with JWT tokens.

**Features**:
- Registration with email/password
- Gender selection (affects 3D mannequin model)
- JWT-based session management
- Profile editing without logout

**Implementation**:
- Password hashing: bcrypt
- Token expiration: 7 days
- Storage: MongoDB `users` collection

**API Endpoints**:
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Authenticate user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

---

### 2. Digital Closet

**Description**: 3D clothing item management system.

**Features**:
- Upload GLB/GLTF 3D models
- Optional thumbnail upload (auto-generated if not provided)
- Metadata tagging (style, occasion, color, brand, season)
- Advanced filtering (6 categories)
- Search functionality
- Edit/delete items

**File Requirements**:
- **3D Model**: .glb or .gltf format, max 100MB
- **Thumbnail**: .png, .jpg, .jpeg, or .webp (optional)

**Implementation**:
- File storage: `/backend/uploads/models/` and `/thumbnails/`
- Unique UUID naming to prevent conflicts
- Automatic thumbnail generation using PIL (if not uploaded)
- MongoDB metadata storage

**API Endpoints**:
- `POST /api/clothing/upload` - Upload new item
- `GET /api/clothing` - List user's items
- `PUT /api/clothing/{item_id}` - Update item
- `DELETE /api/clothing/{item_id}` - Delete item

---

### 3. Shared Library

**Description**: Community-contributed clothing collection accessible to all users.

**Features**:
- Browse curated collection (25+ items)
- Gender-specific filtering
- Category filtering (upper/lower)
- One-click add to personal closet
- User contributions via upload

**Upload Requirements**:
- Name, category, gender (required)
- GLB model + thumbnail (both required)
- Style, occasion, color, brand, description (optional)

**Implementation**:
- Separate storage: `/backend/uploads/library/`
- Dedicated MongoDB collection: `library_items`
- Tracks uploader: `uploaded_by` field
- Duplicate prevention when adding to closet

**API Endpoints**:
- `GET /api/library/items` - List library items
- `POST /api/library/upload` - Upload new library item
- `POST /api/library/add-to-closet/{item_id}` - Add to personal closet

---

### 4. Outfit Composer

**Description**: Interactive 3D outfit creation and visualization.

**Features**:
- Drag-and-drop item placement
- Real-time 3D preview with mannequin
- Auto-rotate toggle
- Background color customization
- Separate search for upper/lower items
- Horizontal carousel layout
- Save outfits with optional tags

**3D Rendering**:
- Library: Three.js via React Three Fiber
- Controls: OrbitControls for camera manipulation
- Models: GLB format with PBR materials
- Performance: Optimized for local rendering

**Implementation**:
- Drag-and-drop: @dnd-kit/core
- 3D canvas: @react-three/fiber
- State management: React hooks
- Gender-specific mannequin models

**API Endpoints**:
- `POST /api/outfits` - Create outfit
- `GET /api/outfits` - List user's outfits
- `GET /api/outfits/{outfit_id}` - Get outfit details
- `PUT /api/outfits/{outfit_id}` - Update outfit
- `DELETE /api/outfits/{outfit_id}` - Delete outfit

---

### 5. Wear History & Calendar

**Description**: Track when outfits are worn with calendar visualization.

**Features**:
- Log outfit wears with date
- Schedule outfits for future dates
- Add notes to wear logs
- Calendar view of wear history
- Edit/delete wear logs

**Real-time Notifications**:
When an outfit is logged as worn:
1. System checks for same-day repetition
2. If worn 2+ times today, generates instant notification
3. Notification appears in real-time without manual refresh

**Implementation**:
- Storage: MongoDB `wear_history` collection
- Calendar: date-fns for date manipulation
- Scheduling: ISO date format storage
- Real-time check: Immediate query on wear log creation

**API Endpoints**:
- `POST /api/wear-history` - Log outfit wear (triggers real-time check)
- `GET /api/wear-history` - Get user's wear history
- `PUT /api/wear-history/{log_id}` - Update wear log
- `DELETE /api/wear-history/{log_id}` - Delete wear log

---

### 6. Smart Recommendations

**Description**: Rule-based outfit suggestion system.

**Algorithm Overview**:
```
INPUT: Wear history, user preferences, current date
PROCESS:
  1. Calculate wear frequency for each outfit
  2. Identify underutilized items (not worn in X days)
  3. Match outfits to genres (Casual, Formal, etc.)
  4. Match outfits to events (Work, Date, etc.)
  5. Sort by least worn
OUTPUT: Categorized recommendations
```

**Recommendation Types**:
1. **Genre-Based**: Casual, Formal, Sporty, Party, Business, Street Style
2. **Event-Based**: Work, Date, Gym, Interview, Casual Outing
3. **Underutilized**: Items not worn in X days (user-configurable)

**Configuration** (Profile → Notification Settings):
- Underutilized threshold: 7-365 days (default: 30)
- Enable/disable recommendations: Toggle

**Implementation**:
- Processing: 100% local, deterministic algorithm
- No AI/ML: Pure rule-based logic
- Performance: O(n) where n = number of outfits
- Caching: None (recalculated on request)

**API Endpoints**:
- `GET /api/recommendations/daily` - Get daily recommendations

---

### 7. Notification System

**Description**: Intelligent, actionable notification system.

**Notification Types**:

| Type | Trigger | Frequency |
|------|---------|-----------|
| **daily_recommendation** | Morning (first API call) | Once per day |
| **scheduled** | Day before scheduled outfit | Once per schedule |
| **repetition** (same-day) | Outfit worn 2+ times same day | **Real-time** on wear log |
| **repetition** (monthly) | Outfit worn X+ times in 30 days | Weekly check |
| **underutilized** | Item not worn in X days | Weekly check |

**Real-time Repetition Detection**:
```python
# Triggered automatically on wear log creation
1. Count today's wears for this outfit
2. If count >= 2:
   - Create repetition notification
   - Link to outfit (for navigation)
   - Display immediately in UI
```

**Interactive Features**:
- Click notification → Navigate to Outfit Composer
- Notification pre-loads the outfit on mannequin
- Auto-mark as read on click
- "View in Composer" action button

**Configuration** (Profile → Notification Settings):
- Weekly repetition threshold: 1-7 times (default: 2)
- Monthly repetition threshold: 1-30 times (default: 3)
- Underutilized days: 7-365 (default: 30)
- Enable recommendations: Toggle

**Implementation**:
- Storage: MongoDB `notifications` collection
- Real-time: Direct database insertion on trigger
- No polling: Event-driven architecture
- Badge count: Context API with MongoDB Change Streams

**API Endpoints**:
- `POST /api/notifications/generate-smart` - Generate all notifications
- `GET /api/notifications` - List user's notifications
- `PUT /api/notifications/{notif_id}/read` - Mark as read
- `POST /api/notifications/mark-all-read` - Mark all as read

---

### 8. Advanced Filtering

**Description**: Multi-dimensional search and filter system.

**Filter Categories**:
1. **Category**: Upper / Lower
2. **Style**: Casual, Formal, Sporty, Party, Business, Street Style
3. **Occasion**: Work, Date, Gym, Interview, Casual Outing
4. **Brand**: Dynamic (based on user's items)
5. **Color**: Dynamic
6. **Season**: Dynamic

**Search Capabilities**:
- Name matching
- Brand matching
- Style matching
- Occasion matching
- Tag matching

**Implementation**:
- Client-side filtering: Real-time, no API calls
- Case-insensitive search
- Multiple filters: AND logic
- Performance: O(n) where n = number of items

---

## API Reference

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword123",
  "sex": "male"
}

Response: 200 OK
{
  "access_token": "eyJhbGc...",
  "token_type": "bearer",
  "user": {
    "id": "uuid",
    "full_name": "John Doe",
    "email": "john@example.com",
    "preferences": {
      "sex": "male",
      "modelPath": "/models/Male_Base_Model.glb"
    }
  }
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securepassword123"
}

Response: 200 OK
{
  "access_token": "eyJhbGc...",
  "token_type": "bearer"
}
```

### Clothing Endpoints

#### Upload Clothing Item
```http
POST /api/clothing/upload
Content-Type: multipart/form-data
Authorization: Bearer {token}

Form Data:
- file: [GLB file] (required)
- thumbnail: [Image file] (optional)
- name: "Blue Jeans" (required)
- category: "lower" (required)
- style: "Casual" (optional)
- occasion: "Casual Outing" (optional)
- color: "Blue" (optional)
- brand: "Levi's" (optional)
- season: "All Season" (optional)

Response: 200 OK
{
  "id": "uuid",
  "name": "Blue Jeans",
  "category": "lower",
  "thumbnailUrl": "/api/uploads/thumbnails/uuid.png",
  "modelUrl": "/api/uploads/models/uuid.glb",
  "created_at": "2025-12-07T10:00:00Z"
}
```

### Library Endpoints

#### Upload to Library
```http
POST /api/library/upload
Content-Type: multipart/form-data
Authorization: Bearer {token}

Form Data:
- glb_file: [GLB file] (required)
- thumbnail: [Image file] (required)
- name: "Classic White Shirt" (required)
- category: "upper" (required)
- gender: "male" (required)
- style: "Formal" (optional)
- occasion: "Work" (optional)
- color: "White" (optional)
- brand: "Library Collection" (optional)
- description: "Professional dress shirt" (optional)

Response: 200 OK
{
  "message": "Item uploaded to library successfully",
  "item": {
    "id": "uuid",
    "name": "Classic White Shirt",
    "category": "upper",
    "gender": "male",
    "thumbnailUrl": "/api/uploads/library/thumbnails/uuid.png",
    "modelUrl": "/api/uploads/library/models/uuid.glb",
    "uploaded_by": "user_uuid"
  }
}
```

### Wear History Endpoints

#### Log Outfit Wear (Real-time Notification Trigger)
```http
POST /api/wear-history
Content-Type: application/json
Authorization: Bearer {token}

{
  "outfit_id": "uuid",
  "worn_date": "2025-12-07T10:00:00Z",
  "notes": "Perfect for the office"
}

Response: 200 OK
{
  "id": "uuid",
  "user_id": "user_uuid",
  "outfit_id": "outfit_uuid",
  "worn_date": "2025-12-07T10:00:00Z",
  "notes": "Perfect for the office",
  "created_at": "2025-12-07T10:00:00Z"
}

// If repetition detected, notification is auto-created in database
// Frontend will receive it on next notification fetch/poll
```

---

## Database Schema

### Collections Overview

```
lumecloset (database)
├── users
├── clothing_items
├── outfits
├── wear_history
├── notifications
└── library_items
```

### users
```javascript
{
  _id: ObjectId,
  id: String (UUID),
  full_name: String,
  email: String (unique),
  password_hash: String (bcrypt),
  preferences: {
    sex: String ("male" | "female"),
    modelPath: String,
    notifications: {
      repetition_weekly: Number (default: 2),
      repetition_monthly: Number (default: 3),
      underutilized_days: Number (default: 30),
      enable_recommendations: Boolean (default: true)
    }
  },
  created_at: ISODate
}
```

### clothing_items
```javascript
{
  _id: ObjectId,
  id: String (UUID),
  user_id: String (UUID),
  name: String,
  category: String ("upper" | "lower"),
  style: String (optional),
  occasion: String (optional),
  color: String (optional),
  brand: String (optional),
  season: String (optional),
  custom_tags: Array<String>,
  thumbnailUrl: String,
  modelUrl: String,
  created_at: ISODate,
  updated_at: ISODate
}
```

### outfits
```javascript
{
  _id: ObjectId,
  id: String (UUID),
  user_id: String (UUID),
  name: String,
  occasion: String (optional),
  upper_item_id: String (UUID, optional),
  lower_item_id: String (UUID, optional),
  thumbnail: String (optional),
  tags: Array<String> (genres/events),
  created_at: ISODate
}
```

### wear_history
```javascript
{
  _id: ObjectId,
  id: String (UUID),
  user_id: String (UUID),
  outfit_id: String (UUID),
  worn_date: ISODate,
  scheduled_date: ISODate (optional),
  notes: String (optional),
  created_at: ISODate
}
```

### notifications
```javascript
{
  _id: ObjectId,
  id: String (UUID),
  user_id: String (UUID),
  type: String ("repetition" | "underutilized" | "recommendation" | "scheduled" | "daily_recommendation"),
  message: String,
  related_item_id: String (UUID, optional),
  outfit_id: String (UUID, optional),
  action_url: String (optional),
  is_read: Boolean (default: false),
  created_at: ISODate
}
```

### library_items
```javascript
{
  _id: ObjectId,
  id: String (UUID),
  name: String,
  category: String ("upper" | "lower"),
  gender: String ("male" | "female"),
  style: String (optional),
  occasion: String (optional),
  color: String (optional),
  brand: String (default: "Library Collection"),
  description: String (optional),
  thumbnailUrl: String,
  modelUrl: String,
  created_at: ISODate,
  uploaded_by: String (UUID)
}
```

---

## Technical References

### Core Dependencies

**Backend (requirements.txt)**:
```
fastapi==0.109.0
uvicorn[standard]==0.27.0
motor==3.3.2
pymongo==4.6.1
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-multipart==0.0.6
aiofiles==23.2.1
Pillow==10.2.0
python-dotenv==1.0.0
```

**Frontend (package.json)**:
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.21.0",
    "@react-three/fiber": "^8.15.0",
    "@react-three/drei": "^9.92.0",
    "three": "^0.160.0",
    "@dnd-kit/core": "^6.1.0",
    "axios": "^1.6.0",
    "date-fns": "^3.0.0",
    "sonner": "^1.3.0",
    "tailwindcss": "^3.4.0"
  }
}
```

### Design Patterns

1. **Repository Pattern**: Database access abstracted through MongoDB driver
2. **JWT Authentication**: Stateless session management
3. **Context API**: Global state management (Auth, Notifications, Sidebar)
4. **Compound Components**: Reusable UI components (Dialog, Label, etc.)
5. **Hooks Pattern**: Custom hooks for side effects and state

### Security Considerations

1. **Password Storage**: bcrypt with auto-generated salts
2. **JWT Secrets**: Stored in environment variables
3. **File Validation**: Type and size checking on upload
4. **CORS**: Configured for local development
5. **Input Sanitization**: FastAPI Pydantic models
6. **No External APIs**: Zero data leakage to third parties

### Performance Optimizations

1. **Lazy Loading**: Components loaded on demand
2. **Memoization**: React.memo for expensive components
3. **Debouncing**: Search input with debounce
4. **Pagination**: Limited query results (1000 max)
5. **Image Optimization**: Thumbnail generation at 85% quality
6. **MongoDB Indexing**: Indexed on user_id, id fields

### File Structure
```
/app
├── backend/
│   ├── server.py              # Main FastAPI application
│   ├── seed_library.py        # Library population script
│   ├── requirements.txt       # Python dependencies
│   ├── .env                   # Environment variables
│   └── uploads/               # File storage
│       ├── models/            # User GLB files
│       ├── thumbnails/        # User thumbnails
│       └── library/           # Shared library files
├── frontend/
│   ├── public/
│   │   └── models/            # Mannequin GLB files
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   ├── context/           # Context providers
│   │   ├── pages/             # Page components
│   │   ├── utils/             # Utility functions
│   │   └── App.js             # Root component
│   ├── package.json           # Node dependencies
│   └── .env                   # Environment variables
├── FEATURE_DOCUMENTATION.md   # Feature guides
├── COMPREHENSIVE_DOCUMENTATION.md  # This file
└── README.md                  # Quick start guide
```

### Research & Academic References

1. **3D Web Graphics**:
   - "WebGL Programming Guide" by Kouichi Matsuda and Rodger Lea
   - Three.js Documentation: https://threejs.org/docs/

2. **Recommendation Systems**:
   - "Recommender Systems: The Textbook" by Charu C. Aggarwal
   - Rule-Based Systems: https://en.wikipedia.org/wiki/Rule-based_system

3. **Offline-First Applications**:
   - "Progressive Web Apps" by Jason Grigsby
   - Service Workers: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API

4. **React Architecture**:
   - "React - The Complete Guide" by Maximilian Schwarzmüller
   - React Documentation: https://react.dev/

5. **FastAPI**:
   - Official Documentation: https://fastapi.tiangolo.com/
   - "FastAPI - Modern Python Web Development" by Bill Lubanovic

6. **MongoDB**:
   - "MongoDB: The Definitive Guide" by Shannon Bradshaw et al.
   - MongoDB Manual: https://www.mongodb.com/docs/manual/

### Known Limitations

1. **File Size**: GLB files limited to 100MB (configurable)
2. **Browser Compatibility**: Requires WebGL 2.0 support
3. **Performance**: 3D rendering performance depends on GPU
4. **Concurrent Users**: Single-user application (no multi-user support)
5. **Data Backup**: User responsible for local database backups

### Troubleshooting

**Issue**: MongoDB connection failed
**Solution**: Ensure MongoDB service is running: `mongod --version`

**Issue**: Port already in use
**Solution**: Change ports in .env files or kill existing process

**Issue**: 3D models not loading
**Solution**: Check GLB file format and browser WebGL support

**Issue**: Hot reload not working
**Solution**: Restart both backend and frontend servers

---

## Maintenance & Updates

### Regular Maintenance
- Monthly dependency updates (check for security patches)
- Database backup recommended (use `mongodump`)
- Clear unused files in `/uploads` if storage is limited

### Version Information
- **Current Version**: 1.0.0
- **Last Updated**: December 2025
- **Python Version**: 3.11+
- **Node Version**: 18.x+
- **MongoDB Version**: 7.0+

---

## Support & Contributing

For issues, questions, or contributions:
1. Check this documentation first
2. Review FEATURE_DOCUMENTATION.md
3. Inspect browser console for errors
4. Check backend logs for API errors

---

**End of Comprehensive Documentation**
