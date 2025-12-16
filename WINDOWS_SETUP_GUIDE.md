# LumeCloset - Windows Local Setup Guide

## 🎯 100% Offline Installation for Windows + VS Code + MongoDB

This guide will help you set up LumeCloset completely offline on your Windows machine.

---

## 📋 Prerequisites (Download Once)

### 1. Install Node.js
- Download: https://nodejs.org/en/download/ (LTS version)
- Version: 18.x or higher
- Install with default settings
- Verify: Open CMD and run `node --version`

### 2. Install Python
- Download: https://www.python.org/downloads/windows/
- Version: 3.10 or higher
- **IMPORTANT**: Check "Add Python to PATH" during installation
- Verify: Open CMD and run `python --version`

### 3. Install MongoDB Community Server
- Download: https://www.mongodb.com/try/download/community
- Choose: Windows x64 MSI
- Install as a Windows Service
- Install MongoDB Compass (GUI included)
- Verify: Open MongoDB Compass and connect to `mongodb://localhost:27017`

### 4. Install VS Code
- Download: https://code.visualstudio.com/download
- Install with default settings
- Recommended Extensions:
  - Python
  - ESLint
  - Prettier

### 5. Install Yarn (Optional but recommended)
- Open CMD as Administrator
- Run: `npm install -g yarn`
- Verify: `yarn --version`

---

## 📦 Project Installation

### Step 1: Extract Project Files
1. Extract the `lumecloset.zip` to your desired location
   Example: `C:\Projects\lumecloset\`

2. Open VS Code
   - File → Open Folder → Select `lumecloset` folder

### Step 2: Backend Setup

1. Open Terminal in VS Code (Ctrl + `)

2. Navigate to backend:
```bash
cd backend
```

3. Install Python dependencies:
```bash
pip install -r requirements.txt
```

4. Verify `.env` file exists:
```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="lumecloset"
CORS_ORIGINS="*"
SECRET_KEY="lumecloset_secret_key_2025_secure_random_string"
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_DAYS=7
```

### Step 3: Frontend Setup

1. In VS Code terminal:
```bash
cd frontend
```

2. Install Node dependencies:
```bash
yarn install
# OR if you don't have yarn:
npm install
```

3. Verify `.env` file:
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## 🚀 Running the Application

### Option 1: Using Separate Terminals (Recommended)

**Terminal 1 - Backend:**
```bash
cd backend
python -m uvicorn server:app --host 0.0.0.0 --port 8000 --reload
```
You should see: `Uvicorn running on http://0.0.0.0:8001`

**Terminal 2 - Frontend:**
```bash
cd frontend
yarn start
# OR
npm start
```
Browser will auto-open at: `http://localhost:3000`

### Option 2: Using Scripts (Create Batch Files)

Create `start-backend.bat`:
```batch
@echo off
cd backend
python -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload
pause
```

Create `start-frontend.bat`:
```batch
@echo off
cd frontend
yarn start
pause
```

**Usage:** Double-click each `.bat` file

---

## 🗄️ MongoDB Setup

### Using MongoDB Compass (GUI)

1. Open MongoDB Compass
2. Connect to: `mongodb://localhost:27017`
3. Create database: `lumecloset`
4. Collections will be auto-created when you use the app

### Using MongoDB Shell

1. Open CMD
2. Run: `mongosh`
3. Create database:
```javascript
use lumecloset
db.users.insertOne({test: "setup"})
db.users.deleteOne({test: "setup"})
```

---

## 📂 Directory Structure

```
lumecloset/
├── backend/
│   ├── server.py           # Main FastAPI app
│   ├── requirements.txt    # Python dependencies
│   ├── .env               # Backend config
│   └── uploads/           # User uploaded files
│       ├── models/        # GLB/GLTF files
│       └── thumbnails/    # Generated images
│
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── pages/         # All page components
│   │   ├── components/    # Reusable components
│   │   ├── context/       # Auth context
│   │   └── utils/         # API utilities
│   ├── public/
│   │   └── models/        # Base mannequin models
│   ├── package.json
│   └── .env              # Frontend config
│
├── README.md
├── WINDOWS_SETUP_GUIDE.md (this file)
└── TECHNICAL_DOCUMENTATION.md
```

---

## ✅ Verification Checklist

After starting both servers, verify:

- [ ] Backend running at `http://localhost:8001`
- [ ] Frontend running at `http://localhost:3000`
- [ ] MongoDB connected at `mongodb://localhost:27017`
- [ ] Can access landing page
- [ ] Can register new account
- [ ] Can login successfully
- [ ] Can upload GLB/GLTF files
- [ ] 3D mannequin displays properly
- [ ] Can create and save outfits
- [ ] Notifications system works

---

## 🔧 Troubleshooting

### Backend Won't Start

**Error: "python: command not found"**
- Solution: Reinstall Python and check "Add to PATH"
- Verify: `python --version` in CMD

**Error: "No module named 'fastapi'"**
- Solution: `pip install -r requirements.txt`

**Error: "Address already in use"**
- Solution: Kill process using port 8001
  ```bash
  netstat -ano | findstr :8001
  taskkill /PID <PID_NUMBER> /F
  ```

### Frontend Won't Start

**Error: "yarn: command not found"**
- Solution: Use `npm start` instead
- Or install yarn: `npm install -g yarn`

**Error: "Port 3000 is already in use"**
- Solution: Press `Y` when asked to use different port
- Or kill process on port 3000

**Error: "Module not found"**
- Solution: Delete `node_modules` and reinstall
  ```bash
  rm -rf node_modules
  yarn install
  ```

### MongoDB Issues

**Can't connect to MongoDB**
- Solution: Start MongoDB service
  ```bash
  # Windows Services
  services.msc → MongoDB Server → Start
  ```

**MongoDB Compass won't connect**
- Check connection string: `mongodb://localhost:27017`
- Verify MongoDB service is running

### 3D Models Not Loading

**Black screen in 3D viewer**
- Check browser console (F12) for errors
- Verify GLB files are in correct format
- Try uploading smaller test files first

**Mannequin not visible**
- Verify files exist: `frontend/public/models/Male_Base_Model.glb`
- Clear browser cache (Ctrl + Shift + Delete)
- Restart frontend server

---

## 🌐 Network Access (Optional)

### Access from Other Devices on Same Network

1. Find your Windows IP address:
   ```bash
   ipconfig
   # Look for IPv4 Address
   ```

2. Update frontend `.env`:
   ```env
   REACT_APP_BACKEND_URL=http://YOUR_IP:8001
   ```

3. Start backend with:
   ```bash
   python -m uvicorn server:app --host 0.0.0.0 --port 8001
   ```

4. Access from other devices:
   - Frontend: `http://YOUR_IP:3000`
   - Backend: `http://YOUR_IP:8001`

---

## 🔐 Security Notes

### For Local Use Only
- Default secret key is for development
- Change `SECRET_KEY` in `.env` for production
- MongoDB has no authentication by default (local only)

### For Production Deployment
1. Change all secret keys
2. Enable MongoDB authentication
3. Use HTTPS
4. Configure firewall rules
5. Set proper CORS origins

---

## 📊 Performance Tips

### Optimize for Better Performance

1. **Limit File Sizes**
   - Keep GLB files under 50MB
   - Compress models using glTF tools

2. **Browser Recommendations**
   - Use Chrome or Edge (best WebGL support)
   - Enable hardware acceleration
   - Close unnecessary tabs

3. **MongoDB Optimization**
   - Create indexes on frequently queried fields
   - Regular database cleanup

---

## 🔄 Updates and Backup

### Backup Your Data

1. **MongoDB Data:**
   ```bash
   mongodump --db lumecloset --out C:\backup\lumecloset
   ```

2. **Uploaded Files:**
   - Copy `backend/uploads/` folder

### Restore Data

1. **MongoDB:**
   ```bash
   mongorestore --db lumecloset C:\backup\lumecloset\lumecloset
   ```

2. **Files:**
   - Paste back to `backend/uploads/`

---

## 🎓 Usage Guide

### First Time Setup

1. **Start servers** (Backend + Frontend)
2. **Register account** with your name, email, and password
3. **Select mannequin** (male or female)
4. **Upload clothing** from Digital Closet
5. **Create outfits** in Outfit Composer
6. **Track history** in Outfit History

### Daily Usage

1. Start backend and frontend
2. Login with your credentials
3. Browse your closet
4. Create new outfits
5. Check notifications for recommendations

---

## 📞 Support

### Getting Help

1. Check `README.md` for general info
2. Review `TECHNICAL_DOCUMENTATION.md` for architecture
3. Check browser console (F12) for errors
4. Verify all services are running

### Common Questions

**Q: Do I need internet to use LumeCloset?**
A: No! It's 100% offline after initial installation.

**Q: Can I use it on multiple computers?**
A: Yes, copy the entire folder and follow setup on each PC.

**Q: What file formats are supported?**
A: GLB and GLTF 3D model files only.

**Q: Can I switch between male/female mannequins?**
A: Yes, in Profile settings. Warning: may affect saved outfits.

**Q: How do I reset my password?**
A: Use Profile → Change Password (requires old password).

---

## 🎉 Success!

If you can:
- ✅ Register and login
- ✅ See the 3D mannequin
- ✅ Upload clothing items
- ✅ Create and save outfits
- ✅ View notifications

**Congratulations! LumeCloset is working perfectly offline! 🎊**

---

## 📝 Quick Reference

### Essential Commands

```bash
# Start Backend
cd backend
python -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Start Frontend
cd frontend
yarn start

# MongoDB Shell
mongosh

# Check Python packages
pip list

# Check Node packages
yarn list
```

### Essential URLs

- Frontend: http://localhost:3000
- Backend API: http://localhost:8001
- API Docs: http://localhost:8001/docs
- MongoDB: mongodb://localhost:27017

---

**Made with ❤️ - LumeCloset by Emergent**
