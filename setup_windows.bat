@echo off
REM ================================================
REM LumeCloset - Local Setup Script for Windows
REM ================================================

echo.
echo ===============================================
echo    LumeCloset - Local Setup Script
echo ===============================================
echo.

REM Check if MongoDB is installed
echo [Step 1/5] Checking MongoDB...
where mongod >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo    ERROR: MongoDB not found!
    echo    Please install MongoDB from: https://www.mongodb.com/try/download/community
    echo    After installation, run this script again.
    pause
    exit /b 1
)
echo    MongoDB found!

REM Check if Python is installed
echo [Step 2/5] Checking Python...
python --version >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo    ERROR: Python not found!
    echo    Please install Python 3.9-3.11 from: https://www.python.org
    pause
    exit /b 1
)
echo    Python found!

REM Check if Node.js is installed
echo [Step 3/5] Checking Node.js...
node --version >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo    ERROR: Node.js not found!
    echo    Please install Node.js from: https://nodejs.org
    pause
    exit /b 1
)
echo    Node.js found!

REM Check if Yarn is installed
echo [Step 4/5] Checking Yarn...
yarn --version >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo    Yarn not found, installing...
    npm install -g yarn
)
echo    Yarn found!

echo.
echo [Step 5/5] Setup complete! Starting services...
echo.

REM Create data directory for MongoDB
if not exist "C:\data\db" mkdir "C:\data\db"

echo.
echo ===============================================
echo    Starting LumeCloset
echo ===============================================
echo.
echo Instructions:
echo 1. Open Terminal 1 - Start MongoDB:
echo    mongod --dbpath C:\data\db
echo.
echo 2. Open Terminal 2 - Start Backend:
echo    cd backend
echo    pip install -r requirements.txt
echo    python -m uvicorn server:app --host 0.0.0.0 --port 8001
echo.
echo 3. Open Terminal 3 - Start Frontend:
echo    cd frontend
echo    yarn install
echo    yarn start
echo.
echo 4. Open browser: http://localhost:3000
echo.
echo ===============================================
echo.

pause
