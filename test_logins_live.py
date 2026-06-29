import httpx
import asyncio
import time

API_URL = "http://localhost:8000/api/auth/login"

ACCOUNTS = [
    {"role": "Admin", "email": "admin@healthclaim.com", "password": "password"},
    {"role": "Insurer", "email": "insurer@healthclaim.com", "password": "password"},
    {"role": "Hospital", "email": "hospital@healthclaim.com", "password": "password"},
    {"role": "Patient", "email": "patient@healthclaim.com", "password": "password"},
]

async def test_logins():
    print("Testing logins...")
    async with httpx.AsyncClient() as client:
        # Wait for the server to start
        for _ in range(5):
            try:
                res = await client.get("http://localhost:8000/health")
                if res.status_code == 200:
                    break
            except Exception:
                time.sleep(1)
        else:
            print("Failed to connect to the backend server.")
            return

        for account in ACCOUNTS:
            print(f"Testing {account['role']} ({account['email']})...", end=" ")
            try:
                res = await client.post(API_URL, json={"email": account["email"], "password": account["password"]})
                print(f"Status={res.status_code}, Body={res.text[:200]}")
            except Exception as e:
                print(f"ERROR: {e}")

if __name__ == "__main__":
    asyncio.run(test_logins())
