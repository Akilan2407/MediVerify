import httpx
import asyncio
import time
import statistics

BASE_URL = "http://127.0.0.1:8000"

async def authenticate(client: httpx.AsyncClient) -> str:
    response = await client.post(f"{BASE_URL}/api/auth/login", json={
        "email": "patient@healthclaim.com",
        "password": "password"
    })
    if response.status_code != 200:
        print(f"Failed to authenticate: {response.text}")
        return ""
    return response.json()["token"]

async def run_perf_test():
    print("Starting Performance Test for Patient Module (XAI Features)...")
    
    submit_times = []
    overturn_times = []
    fetch_times = []

    async with httpx.AsyncClient() as client:
        token = await authenticate(client)
        if not token:
            return
            
        headers = {"Authorization": f"Bearer {token}"}
        NUM_REQUESTS = 50

        res_h = await client.get(f"{BASE_URL}/api/hospitals", headers=headers)
        hospital_id = res_h.json()[0]["user_id"]

        print(f"Testing Claim Submission (Fraud Check + XAI Flagging) - {NUM_REQUESTS} requests...")
        for i in range(NUM_REQUESTS):
            payload = {
                "patient_id": "patient@healthclaim.com",
                "hospital_id": hospital_id,
                "total_amount": 2000.0,
                "bill_items": [
                    {
                        "bill_category": "Diagnostics",
                        "bill_item_name": "MRI Scan",
                        "quantity": 1,
                        "unit_price": 2000.0, # High price to trigger flag
                        "total_price": 2000.0
                    }
                ]
            }
            start_time = time.perf_counter()
            res = await client.post(f"{BASE_URL}/api/claims/submit", json=payload, headers=headers)
            end_time = time.perf_counter()
            submit_times.append(end_time - start_time)
            if res.status_code in (200, 201):
                data = res.json()
                if data.get("success"):
                    claim_id = data["claim_id"]
                    
                    # Fetch claim to get the item_id
                    start_time = time.perf_counter()
                    res_get = await client.get(f"{BASE_URL}/api/claims/{claim_id}", headers=headers)
                    end_time = time.perf_counter()
                    fetch_times.append(end_time - start_time)
                    claim_info = res_get.json()
                    
                    if claim_info.get("items") and len(claim_info["items"]) > 0:
                        item_id = claim_info["items"][0]["id"]
                        
                        # Submit evidence to overturn
                        ev_payload = {"item_id": item_id, "evidence": "Perf test evidence"}
                        start_time = time.perf_counter()
                        res_ev = await client.post(f"{BASE_URL}/api/claims/{claim_id}/evidence", json=ev_payload, headers=headers)
                        end_time = time.perf_counter()
                        overturn_times.append(end_time - start_time)
            else:
                if i == 0:
                    print(f"Submit failed: {res.text}")

        def print_stats(name, times):
            if not times: return
            print(f"\n--- {name} ({len(times)} requests) ---")
            print(f"Average: {statistics.mean(times)*1000:.2f} ms")
            print(f"Median:  {statistics.median(times)*1000:.2f} ms")
            print(f"Max:     {max(times)*1000:.2f} ms")
            print(f"Min:     {min(times)*1000:.2f} ms")

        print_stats("Claim Submission (includes fraud calc & DB insert)", submit_times)
        print_stats("Fetch Claim Details", fetch_times)
        print_stats("Overturn Flag (DB update & immediate recalculation)", overturn_times)

if __name__ == "__main__":
    asyncio.run(run_perf_test())
