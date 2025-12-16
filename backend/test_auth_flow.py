#!/usr/bin/env python3
"""
Comprehensive test of registration and login flows.
Tests:
1. Register a new user
2. Login with the new user
3. Verify token is returned and can be used to access /auth/me
4. Verify user data is stored in MongoDB
5. Test invalid login credentials
"""

import requests
import json
from datetime import datetime
import sys

BASE_URL = "http://127.0.0.1:8000/api"

def print_test(name):
    print(f"\n{'='*60}")
    print(f"TEST: {name}")
    print('='*60)

def print_success(msg):
    print(f"✅ {msg}")

def print_error(msg):
    print(f"❌ {msg}")
    sys.exit(1)

def print_info(msg):
    print(f"ℹ️  {msg}")

# Generate unique test user
test_timestamp = str(int(datetime.now().timestamp() * 1000))
test_email = f"testuser_{test_timestamp}@example.com"
test_password = "TestPassword123!"
test_full_name = f"Test User {test_timestamp}"

print("\n" + "="*60)
print("LUME CLOSET - AUTH FLOW TEST")
print("="*60)
print(f"Test User: {test_email}")
print(f"Test Password: {test_password}")

# ============================================================================
# TEST 1: REGISTER NEW USER
# ============================================================================
print_test("REGISTER NEW USER")

register_payload = {
    "full_name": test_full_name,
    "email": test_email,
    "password": test_password,
    "sex": "male",
    "preferred_styles": ["Casual", "Business"],
    "preferred_occasions": ["Work", "Casual Outing"],
    "favorite_colors": ["Blue", "Black"]
}

try:
    resp = requests.post(
        f"{BASE_URL}/auth/register",
        json=register_payload,
        timeout=10
    )
    
    if resp.status_code != 200:
        print_error(f"Registration failed with status {resp.status_code}: {resp.text}")
    
    data = resp.json()
    
    # Verify response structure
    if "access_token" not in data:
        print_error(f"No access_token in response: {data}")
    
    if "user" not in data:
        print_error(f"No user in response: {data}")
    
    token = data["access_token"]
    user = data["user"]
    
    print_success(f"Registration successful")
    print_info(f"Token received: {token[:20]}...")
    print_info(f"User ID: {user.get('id')}")
    print_info(f"User Email: {user.get('email')}")
    print_info(f"User Full Name: {user.get('full_name')}")
    
except Exception as e:
    print_error(f"Registration request failed: {e}")

# ============================================================================
# TEST 2: VERIFY TOKEN WORKS WITH /auth/me
# ============================================================================
print_test("VERIFY TOKEN WITH /auth/me")

try:
    resp = requests.get(
        f"{BASE_URL}/auth/me",
        headers={"Authorization": f"Bearer {token}"},
        timeout=10
    )
    
    if resp.status_code != 200:
        print_error(f"GET /auth/me failed with status {resp.status_code}: {resp.text}")
    
    me_data = resp.json()
    print_success(f"Token validated successfully")
    print_info(f"Authenticated user: {me_data.get('full_name')} ({me_data.get('email')})")
    
except Exception as e:
    print_error(f"/auth/me request failed: {e}")

# ============================================================================
# TEST 3: LOGIN WITH CREDENTIALS
# ============================================================================
print_test("LOGIN WITH CREDENTIALS")

login_payload = {
    "email": test_email,
    "password": test_password,
    "remember_me": False
}

login_token = None

try:
    resp = requests.post(
        f"{BASE_URL}/auth/login",
        json=login_payload,
        timeout=10
    )
    
    if resp.status_code != 200:
        print_error(f"Login failed with status {resp.status_code}: {resp.text}")
    
    data = resp.json()
    
    if "access_token" not in data:
        print_error(f"No access_token in login response: {data}")
    
    login_token = data["access_token"]
    login_user = data.get("user", {})
    
    print_success(f"Login successful")
    print_info(f"New token received: {login_token[:20]}...")
    print_info(f"User: {login_user.get('full_name')} ({login_user.get('email')})")
    
except Exception as e:
    print_error(f"Login request failed: {e}")

# ============================================================================
# TEST 4: VERIFY LOGIN TOKEN WORKS
# ============================================================================
print_test("VERIFY LOGIN TOKEN WITH /auth/me")

try:
    resp = requests.get(
        f"{BASE_URL}/auth/me",
        headers={"Authorization": f"Bearer {login_token}"},
        timeout=10
    )
    
    if resp.status_code != 200:
        print_error(f"GET /auth/me with login token failed with status {resp.status_code}")
    
    me_data = resp.json()
    print_success(f"Login token validated successfully")
    print_info(f"Authenticated user: {me_data.get('full_name')}")
    
except Exception as e:
    print_error(f"Login token verification failed: {e}")

# ============================================================================
# TEST 5: TEST INVALID CREDENTIALS
# ============================================================================
print_test("TEST INVALID CREDENTIALS (SHOULD FAIL)")

invalid_login = {
    "email": test_email,
    "password": "WrongPassword123!",
    "remember_me": False
}

try:
    resp = requests.post(
        f"{BASE_URL}/auth/login",
        json=invalid_login,
        timeout=10
    )
    
    if resp.status_code == 200:
        print_error(f"Invalid credentials incorrectly succeeded!")
    
    if resp.status_code == 401:
        print_success(f"Invalid credentials correctly rejected with 401")
        print_info(f"Error message: {resp.json().get('detail')}")
    else:
        print_error(f"Unexpected status code: {resp.status_code}")
    
except Exception as e:
    print_error(f"Invalid credentials test failed: {e}")

# ============================================================================
# TEST 6: VERIFY USER IN MONGODB
# ============================================================================
print_test("VERIFY USER IN MONGODB")

try:
    # Try to connect to MongoDB and verify user exists
    from motor.motor_asyncio import AsyncIOMotorClient
    import asyncio
    
    async def check_db():
        client = AsyncIOMotorClient("mongodb://localhost:27017")
        db = client["LumeCloset_db"]
        user_doc = await db.users.find_one({"email": test_email})
        return user_doc
    
    # Run async function
    user_doc = asyncio.run(check_db())
    
    if user_doc:
        print_success(f"User found in MongoDB")
        print_info(f"User ID: {user_doc.get('id')}")
        print_info(f"Email: {user_doc.get('email')}")
        print_info(f"Full Name: {user_doc.get('full_name')}")
        print_info(f"Sex: {user_doc.get('preferences', {}).get('sex')}")
        
        # Check password is hashed (not stored in plain text)
        if "password_hash" in user_doc:
            pwd_hash = user_doc["password_hash"]
            if pwd_hash.startswith("$2b$"):
                print_success(f"Password correctly hashed with bcrypt")
            else:
                print_error(f"Password not properly hashed!")
    else:
        print_error(f"User NOT found in MongoDB!")
    
except Exception as e:
    print_error(f"MongoDB verification failed: {e}")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "="*60)
print("✅ ALL TESTS PASSED!")
print("="*60)
print(f"\nSummary:")
print(f"  ✓ New user registered: {test_email}")
print(f"  ✓ Registration token validated")
print(f"  ✓ User logged in successfully")
print(f"  ✓ Login token validated")
print(f"  ✓ Invalid credentials rejected")
print(f"  ✓ User stored in MongoDB with bcrypt hash")
print("\n🎉 Registration and Login features are working correctly!")
print("="*60 + "\n")
