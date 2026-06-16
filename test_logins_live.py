import httpx
import asyncio
import time

API_URL = "http://localhost:8000/api/auth/login"

ACCOUNTS = [
    {"role": "Admin", "email": "admin@healthclaim.com", "password": "password"},
    {"role": "Insurer", "email": "insurer@healthclaim.com", "password": "password"},
    {"role": "Hospital (verified)", "email": "hospital@healthclaim.com", "password": "password"},
    {"role": "Hospital (unverified)", "email": "stjude@healthclaim.com", "password": "password"},
    {"role": "Patient", "email": "patient@healthclaim.com", "password": "password"},
]

async def test_logins():
    print("Testing logins...")
    async with httpx.AsyncClient() as client:
        # Wait for the server to start
        for _ in range(10):
            try:
                res = await client.get("http://localhost:8000/health")
                if res.status_code == 200:
                    break
            except Exception:
                time.sleep(1)
        else:
            print("Failed to connect to the backend server.")
            return

        all_passed = True
        for account in ACCOUNTS:
            print(f"Testing login for {account['role']} ({account['email']})...", end=" ")
            try:
                res = await client.post(API_URL, json={"email": account["email"], "password": account["password"]})
                if res.status_code == 200:
                    data = res.json()
                    if "access_token" in data:
                        print("✅ SUCCESS (Token received)")
                    else:
                        print("❌ FAILED (No token in response)")
                        all_passed = False
                else:
                    print(f"❌ FAILED (Status: {res.status_code})")
                    print(res.text)
                    all_passed = False
            except Exception as e:
                print(f"❌ FAILED (Error: {e})")
                all_passed = False
        
        if all_passed:
            print("\n🎉 All login tests passed successfully!")
        else:
            print("\n⚠️ Some login tests failed.")

if __name__ == "__main__":
    asyncio.run(test_logins())
