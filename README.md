# LumeCloset - Your 360° Personal Wardrobe Companion

![LumeCloset](https://img.shields.io/badge/version-1.0.0-purple)
![React](https://img.shields.io/badge/React-18.3.1-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110.1-green)
![MongoDB](https://img.shields.io/badge/MongoDB-local-brightgreen)

## Overview

LumeCloset is a comprehensive digital wardrobe management system featuring 3D visualization, smart outfit creation, wear history tracking, and intelligent recommendations. Built for 100% local/offline operation.

## Features

### 🎨 Core Features
- **3D Wardrobe Visualization** - View clothes on realistic male/female mannequins with 360° rotation
- **Smart Outfit Creation** - Mix and match items with drag-and-drop functionality
- **Wear History Tracking** - Log past wears and schedule future outfits with calendar view
- **Smart Notifications** - Rule-based recommendations for underutilized items and wear patterns
- **Digital Closet Management** - Upload GLB/GLTF 3D models with automatic thumbnail generation
- **User Authentication** - Secure registration and login with JWT tokens

### 💫 Technical Highlights
- Dark mode UI with purple/blue gradient theme
- Glass-morphism design with backdrop blur effects
- Real-time 3D rendering with Three.js
- Drag-and-drop clothing attachment to mannequin
- Multi-level undo/redo system
- Responsive design with smooth animations
- 100% offline capable

## Tech Stack

### Frontend
- **React 18.3.1** - UI framework
- **Three.js + React Three Fiber + Drei** - 3D visualization
- **@dnd-kit** - Drag and drop functionality
- **Tailwind CSS** - Styling
- **Shadcn/UI** - Component library
- **React Router DOM** - Navigation
- **Axios** - API communication
- **Lucide React** - Icons
- **Sonner** - Toast notifications

### Backend
- **FastAPI** - Web framework
- **Motor** - Async MongoDB driver
- **Pydantic** - Data validation
- **Pillow** - Image processing
- **Python-JOSE** - JWT authentication
- **Passlib** - Password hashing

### Database
- **MongoDB** - Local database
- **UUID-based primary keys** - No ObjectId serialization issues
- **Local file storage** - 3D models and thumbnails

## Installation & Setup

### Prerequisites
- Python 3.10+
- Node.js 16+
- MongoDB (local installation)
- Yarn package manager

### Backend Setup

```bash
cd /app/backend

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
# Edit .env file with your MongoDB connection
MONGO_URL="mongodb://localhost:27017"
DB_NAME="lumecloset"
SECRET_KEY="your_secret_key_here"

# Start the backend server
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend Setup

```bash
cd /app/frontend

# Install dependencies
yarn install

# Configure environment variables
# Edit .env file
REACT_APP_BACKEND_URL=http://localhost:8001

# Start the frontend
yarn start
```

### MongoDB Setup

```bash
# Start MongoDB locally
mongod --dbpath /path/to/your/data

# Or using MongoDB Compass
# Connect to: mongodb://localhost:27017
# Database: lumecloset
```

## Project Structure

```
/app/
├── backend/
│   ├── server.py              # Main FastAPI application
│   ├── requirements.txt       # Python dependencies
│   ├── .env                   # Environment configuration
│   └── uploads/              # Uploaded files directory
│       ├── models/           # GLB/GLTF files
│       └── thumbnails/       # Generated thumbnails
│
├── frontend/
│   ├── public/
│   │   └── models/           # Base mannequin models
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.js
│   │   │   ├── Mannequin3D.js
│   │   │   └── ui/           # Shadcn components
│   │   ├── pages/
│   │   │   ├── LandingPage.js
│   │   │   ├── RegisterPage.js
│   │   │   ├── LoginPage.js
│   │   │   ├── Dashboard.js
│   │   │   ├── DigitalCloset.js
│   │   │   ├── OutfitComposer.js
│   │   │   ├── OutfitHistory.js
│   │   │   ├── NotificationsPage.js
│   │   │   └── ProfilePage.js
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── utils/
│   │   │   └── api.js
│   │   ├── App.js
│   │   └── App.css
│   ├── package.json
│   └── .env
│
├── README.md
├── DEPLOYMENT_GUIDE.md
└── TECHNICAL_DOCUMENTATION.md
```

## Database Collections

### users
- User accounts and profiles
- Mannequin preferences (male/female)
- Authentication credentials

### clothing_items
- All clothing entries
- Categories: upper, lower
- Metadata: color, brand, style, season, occasion, tags
- File references: modelUrl, thumbnailUrl

### outfits
- Saved outfit combinations
- References to upper_item_id and lower_item_id
- Occasion and name metadata

### wear_history
- Outfit wear logs
- Past worn dates and future scheduled dates
- Optional notes field

### notifications
- User notifications
- Types: repetition, underutilized, recommendation
- Read/unread status

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user info
- `PUT /api/auth/profile` - Update profile settings

### Clothing Management
- `POST /api/clothing/upload` - Upload new clothing item
- `GET /api/clothing` - Get all user's clothing items
- `PUT /api/clothing/{item_id}` - Update clothing item
- `DELETE /api/clothing/{item_id}` - Delete clothing item

### Outfit Management
- `POST /api/outfits` - Create new outfit
- `GET /api/outfits` - Get all user's outfits
- `GET /api/outfits/{outfit_id}` - Get specific outfit with items
- `PUT /api/outfits/{outfit_id}` - Update outfit metadata
- `DELETE /api/outfits/{outfit_id}` - Delete outfit

### Wear History
- `POST /api/wear-history` - Create wear log
- `GET /api/wear-history` - Get all wear logs
- `PUT /api/wear-history/{log_id}` - Update wear log
- `DELETE /api/wear-history/{log_id}` - Delete wear log

### Notifications
- `GET /api/notifications` - Get all notifications
- `PUT /api/notifications/{notif_id}/read` - Mark as read
- `PUT /api/notifications/mark-all-read` - Mark all as read
- `POST /api/notifications/generate` - Generate smart notifications

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics

## Usage Guide

### 1. Registration
1. Navigate to the landing page
2. Click "Get Started"
3. Fill in your details and select mannequin (male/female)
4. Create account - you'll be automatically logged in

### 2. Upload Clothing Items
1. Go to "Digital Closet"
2. Click "Upload Item"
3. Select GLB/GLTF file (max 100MB)
4. Fill in metadata (name, category, color, brand, etc.)
5. Submit - thumbnail will be auto-generated

### 3. Create Outfits
1. Navigate to "Outfit Composer"
2. Drag items from left panel onto 3D mannequin
3. Rotate and zoom to view from all angles
4. Click "Save" to name and save your outfit
5. Use "Clear" dropdown for undo/remove items

### 4. Track Wear History
1. Go to "Outfit History"
2. Click "Add Log"
3. Select outfit and date (past or future)
4. Add optional notes
5. View in calendar or list mode

### 5. View Notifications
1. Navigate to "Notifications"
2. See alerts for repeated outfits and underutilized items
3. Filter by type: repetition, underutilized, recommendations
4. Mark as read or mark all read

### 6. Update Profile
1. Go to "Profile"
2. Edit name, change password, or switch mannequin
3. **Warning:** Changing mannequin may affect saved outfits

## Features in Detail

### 3D Outfit Composer
- **Drag-and-Drop**: Drag clothing items directly onto the 3D mannequin
- **360° Rotation**: Use mouse to rotate mannequin and view from all angles
- **Zoom Controls**: Scroll to zoom in/out (limited range for optimal viewing)
- **Auto-Rotate**: Enable automatic slow rotation
- **Background Color**: Customize 3D viewer background
- **Multi-level Undo**: Revert clothing attachment actions
- **Clear Options**: Remove upper, lower, or all items
- **Live Preview**: See how clothes look on mannequin in real-time

### Smart Notifications
- **Repetition Alerts**: "You've worn this 3x this month"
- **Underutilized Reminders**: "You haven't worn this in 30 days"
- **Recommendations**: Suggest diverse outfit combinations
- **Customizable Thresholds**: Configure in profile settings

### Search and Filters
- **Search**: By name, brand, or custom tags
- **Category Filter**: Upper or lower items
- **Color Filter**: Filter by color attribute
- **Season Filter**: Spring, summer, fall, winter
- **Real-time Filtering**: Instant results as you type
- **Sort Options**: By date (newest/oldest) or name (A-Z/Z-A)

## Troubleshooting

### Backend Issues
```bash
# Check if backend is running
curl http://localhost:8001/api/

# View backend logs
tail -f /var/log/supervisor/backend.err.log

# Restart backend
sudo supervisorctl restart backend
```

### Frontend Issues
```bash
# Check if frontend is running
curl http://localhost:3000

# View frontend logs
tail -f /var/log/supervisor/frontend.err.log

# Restart frontend
sudo supervisorctl restart frontend
```

### MongoDB Issues
```bash
# Check MongoDB status
mongo --eval "db.stats()"

# View MongoDB logs
tail -f /var/log/mongodb/mongod.log
```

### 3D Model Loading Issues
- Ensure GLB/GLTF files are valid and under 100MB
- Check file permissions in /app/backend/uploads/
- Verify CORS settings in backend .env
- Check browser console for Three.js errors

## Performance Optimization

### Frontend
- Lazy load 3D models only when needed
- Use low-quality thumbnails (300x400px)
- Implement infinite scroll for large item lists
- Cache frequently accessed data

### Backend
- Use async MongoDB operations
- Implement proper indexing on frequently queried fields
- Compress uploaded GLB files if needed
- Use CDN for static assets in production

## Security Considerations

- JWT tokens with configurable expiration
- Password hashing with bcrypt
- CORS configuration for API security
- Input validation with Pydantic
- File upload size limits (100MB)
- Protected routes with authentication middleware

## Future Enhancements

- [ ] Weather-based outfit recommendations
- [ ] Social sharing features
- [ ] Import from online stores
- [ ] AI-powered style matching
- [ ] Color palette analysis
- [ ] Outfit rating system
- [ ] Mobile app version
- [ ] Cloud backup option

## Contributing

This is a personal wardrobe management tool. For improvements:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For issues or questions:
- Create an issue in the repository
- Check existing documentation
- Review troubleshooting section

## Acknowledgments

- Three.js community for 3D rendering
- React Three Fiber for React integration
- Shadcn/UI for beautiful components
- FastAPI for excellent API framework

---

**Made with ❤️ using React, FastAPI, and Three.js**
