"""Test claims API endpoints end-to-end."""
import httpx
import asyncio

BASE = "http://localhost:8000"

async def test_claims():
    async with httpx.AsyncClient() as client:
        # Login as insurer
        res = await client.post(f"{BASE}/api/auth/login", json={"email": "insurer@healthclaim.com", "password": "password"})
        token = res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Get all claims (insurer sees all)
        res = await client.get(f"{BASE}/api/claims/user", headers=headers)
        print(f"Claims list status: {res.status_code}")
        if res.status_code == 200:
            claims = res.json()
            print(f"Total claims: {len(claims)}")
            if claims:
                c = claims[0]
                print(f"Sample: {c['claim_number']} | status={c['claim_status']} | created_at={c['created_at']} | type={type(c['created_at'])}")
        else:
            print(f"ERROR: {res.text[:300]}")

        # Test patient login and their claims
        res2 = await client.post(f"{BASE}/api/auth/login", json={"email": "patient@healthclaim.com", "password": "password"})
        token2 = res2.json()["token"]
        headers2 = {"Authorization": f"Bearer {token2}"}

        res3 = await client.get(f"{BASE}/api/claims/user", headers=headers2)
        print(f"\nPatient claims status: {res3.status_code}")
        if res3.status_code == 200:
            print(f"Patient claims count: {len(res3.json())}")
        else:
            print(f"ERROR: {res3.text[:300]}")

asyncio.run(test_claims())
