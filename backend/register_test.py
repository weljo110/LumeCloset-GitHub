import os
import json
from pathlib import Path
from dotenv import load_dotenv
import urllib.request

ROOT = Path(__file__).parent
load_dotenv(ROOT / '.env')

API = os.environ.get('REACT_APP_BACKEND_URL') or os.environ.get('BACKEND_URL') or 'http://127.0.0.1:8000'
URL = f"{API}/api/auth/register"

# Create a unique test email
import time
suffix = str(int(time.time()))
email = f"test_user_{suffix}@example.com"

payload = {
    "full_name": "Test User",
    "email": email,
    "password": "testpass123",
    "sex": "male",
    "preferred_styles": ["Casual"],
    "preferred_occasions": ["Work"],
    "favorite_colors": ["Blue"]
}

data = json.dumps(payload).encode('utf-8')
req = urllib.request.Request(URL, data=data, headers={'Content-Type': 'application/json'})

print(f"Registering test user: {email} -> {URL}")

try:
    with urllib.request.urlopen(req, timeout=10) as resp:
        body = resp.read().decode('utf-8')
        print('Response status:', resp.status)
        print('Response body:', body)
        resp_json = json.loads(body)
except Exception as e:
    print('Registration request failed:', e)
    raise SystemExit(2)

# Verify in MongoDB using pymongo
from pymongo import MongoClient
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
db_name = os.environ.get('DB_NAME', 'LumeCloset_db')

print(f"Connecting to MongoDB: {mongo_url}, DB: {db_name}")
client = MongoClient(mongo_url, serverSelectionTimeoutMS=5000)
db = client[db_name]

user = db.users.find_one({"email": email}, {"_id": 0})
if user:
    print('User found in DB:')
    print(json.dumps(user, default=str, indent=2))
else:
    print('User not found in DB')

# Print token if present
token = resp_json.get('access_token') or resp_json.get('accessToken') or resp_json.get('token')
if token:
    print('Token received in registration response (truncated):', token[:20] + '...')
else:
    print('No token in response')
