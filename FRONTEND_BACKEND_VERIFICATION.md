# Frontend & Backend Connection Verification

## Setup Status: ✅ Complete

The LumeCloset environment has been successfully configured. Both backend and frontend are ready to run.

---

## Backend Configuration

**Location:** `C:\Users\jomar\LumeCloset-GitHub0\backend`

- Python virtual environment: ✅ Created at `backend/venv`
- Dependencies installed: ✅ From `requirements.minimal.txt`
- Environment file: ✅ `.env` configured with:
  - `MONGO_URL="mongodb://localhost:27017"`
  - `DB_NAME="LumeCloset_db"`
  - `CORS_ORIGINS="*"`
  - Authentication keys and tokens set

**Run Command:**
```powershell
Set-Location "C:\Users\jomar\LumeCloset-GitHub0\backend"
& "C:\Users\jomar\LumeCloset-GitHub0\backend\venv\Scripts\python.exe" server.py
```
Or with auto-reload:
```powershell
python -m uvicorn server:app --host 127.0.0.1 --port 8000 --reload
```

**Server runs on:** `http://127.0.0.1:8000`
**API base:** `http://127.0.0.1:8000/api`

---

## Frontend Configuration

**Location:** `C:\Users\jomar\LumeCloset-GitHub0\frontend`

- Node dependencies: ✅ Installed via yarn (with `--legacy-peer-deps`)
- Environment file: ✅ `.env` configured with:
  - `REACT_APP_BACKEND_URL=http://localhost:8000`
- Package manager: Yarn (v1.22.22)

**Run Command:**
```powershell
Set-Location "C:\Users\jomar\LumeCloset-GitHub0\frontend"
yarn start
```

**Dev server runs on:** `http://localhost:3000`

---

## Backend-Frontend Connection

The frontend is **pre-configured** to connect to the backend:

| Component | Endpoint | Purpose |
|-----------|----------|---------|
| Auth API | `http://localhost:8000/api/auth/` | Login, register, profile |
| Clothing API | `http://localhost:8000/api/clothing/` | Upload & manage clothing items |
| Outfits API | `http://localhost:8000/api/outfits/` | Create & manage outfits |
| Static Files | `http://localhost:8000/api/uploads/` | Models & thumbnails (3D assets) |
| Notifications | `http://localhost:8000/api/notifications/` | Real-time notification streaming |

All API calls use the `REACT_APP_BACKEND_URL` environment variable (`http://localhost:8000`).

---

## How to Run the Full Stack

### In two separate terminals:

**Terminal 1 - Backend:**
```powershell
Set-Location "C:\Users\jomar\LumeCloset-GitHub0\backend"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force; .\venv\Scripts\Activate.ps1
python server.py
```

**Terminal 2 - Frontend:**
```powershell
Set-Location "C:\Users\jomar\LumeCloset-GitHub0\frontend"
yarn start
```

Then open your browser to `http://localhost:3000`.

---

## Prerequisites (Verify Before Running)

- ✅ Python 3.13.7 installed
- ✅ Node.js & npm 10.9.3 installed
- ✅ Yarn 1.22.22 installed
- ⚠️ **MongoDB** running on `localhost:27017` (must be started before running the backend)
- ⚠️ Ports `8000` and `3000` must be available

---

## Notes

- The backend uses FastAPI and emits a deprecation warning about `on_event` handlers (safe to ignore; can be modernized later).
- The frontend uses Create React App with Craco for custom webpack config and Tailwind CSS.
- 3D model support via Three.js (`@react-three/fiber`).
- Real-time notifications via Server-Sent Events (SSE).

**All systems ready for development!** 🚀
