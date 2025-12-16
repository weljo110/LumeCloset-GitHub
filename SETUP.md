# LumeCloset — Local Setup

This file contains minimal, copy-pastable steps to get the backend and frontend running on Windows (PowerShell). Adjust environment values and ports as needed.

**Backend**
- Open PowerShell and change into the backend folder:

```
Set-Location "C:\Users\jomar\LumeCloset-GitHub0\backend"
```

- (Optional) Create a virtual environment (if not already present):

```
python -m venv venv
```

- Activate the venv:

```
# PowerShell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force; .\venv\Scripts\Activate.ps1
```

- Install Python dependencies (minimal):

```
python -m pip install --upgrade pip
python -m pip install -r requirements.minimal.txt
```

- Confirm the `.env` exists and contains necessary values (example keys):

```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="LumeCloset_db"
CORS_ORIGINS="*"
SECRET_KEY="<your-secret>"
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_DAYS=7
```

- Run the backend server (two options):

```
# Option A: Run the module script directly
python server.py

# Option B: Use uvicorn (recommended for reload during development)
# Run from the backend folder
python -m uvicorn server:app --host 127.0.0.1 --port 8000 --reload
```

The API base will be at `http://127.0.0.1:8000/api` by default.

**Frontend**
- Change into the frontend folder:

```
Set-Location "C:\Users\jomar\LumeCloset-GitHub0\frontend"
```

- Install dependencies (use `--legacy-peer-deps` if you hit peer dependency errors):

```
npm install --legacy-peer-deps
```

- Start the dev server:

```
npm start
```

The frontend dev server typically runs at `http://localhost:3000`.

**Notes & Troubleshooting**
- If you use a local MongoDB single-node instance, ensure `MONGO_URL` points to it. Some features (change streams) require a replica set; the backend falls back to polling when necessary.
- If you see FastAPI deprecation warnings about `on_event`, it's safe to run — consider migrating to lifespan handlers later.
- To run backend in the background in PowerShell, use `Start-Process -NoNewWindow -FilePath .\venv\Scripts\python.exe -ArgumentList 'server.py'` or run via a terminal multiplexer.
- To stop the servers, terminate the terminal where they run (Ctrl+C) or close the terminal window.

If you want, I can also add these commands to the project `README.md` instead of `SETUP.md`.
