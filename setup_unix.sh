#!/bin/bash
# ================================================
# LumeCloset - Local Setup Script for macOS/Linux
# ================================================

echo ""
echo "==============================================="
echo "   LumeCloset - Local Setup Script"
echo "==============================================="
echo ""

# Check if MongoDB is installed
echo "[Step 1/5] Checking MongoDB..."
if ! command -v mongod &> /dev/null; then
    echo "   ERROR: MongoDB not found!"
    echo "   Install MongoDB:"
    echo "   - macOS: brew install mongodb-community"
    echo "   - Ubuntu: sudo apt install mongodb"
    exit 1
fi
echo "   MongoDB found!"

# Check if Python is installed
echo "[Step 2/5] Checking Python..."
if ! command -v python3 &> /dev/null; then
    echo "   ERROR: Python3 not found!"
    echo "   Install Python 3.9-3.11 from: https://www.python.org"
    exit 1
fi
echo "   Python found!"

# Check if Node.js is installed
echo "[Step 3/5] Checking Node.js..."
if ! command -v node &> /dev/null; then
    echo "   ERROR: Node.js not found!"
    echo "   Install Node.js from: https://nodejs.org"
    exit 1
fi
echo "   Node.js found!"

# Check if Yarn is installed
echo "[Step 4/5] Checking Yarn..."
if ! command -v yarn &> /dev/null; then
    echo "   Yarn not found, installing..."
    npm install -g yarn
fi
echo "   Yarn found!"

echo ""
echo "[Step 5/5] All prerequisites met!"
echo ""

# Create data directory for MongoDB
mkdir -p ~/data/db

echo ""
echo "==============================================="
echo "   Starting LumeCloset"
echo "==============================================="
echo ""
echo "Instructions:"
echo ""
echo "1. Terminal 1 - Start MongoDB:"
echo "   mongod --dbpath ~/data/db"
echo ""
echo "2. Terminal 2 - Start Backend:"
echo "   cd backend"
echo "   pip3 install -r requirements.txt"
echo "   python3 -m uvicorn server:app --host 0.0.0.0 --port 8001"
echo ""
echo "3. Terminal 3 - Start Frontend:"
echo "   cd frontend"
echo "   yarn install"
echo "   yarn start"
echo ""
echo "4. Open browser: http://localhost:3000"
echo ""
echo "==============================================="
echo ""
