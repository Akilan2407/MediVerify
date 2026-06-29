"""Debug script to verify password hashes for seeded users."""
import sys
sys.path.insert(0, '.')
from dotenv import load_dotenv
load_dotenv()

import os
from ledger.db import Database
from api.services.users_service import verify_password

dsn = os.environ.get('LEDGER_DATABASE_URL', '')
db = Database(dsn)
db.connect()

with db._cursor() as cur:
    cur.execute('SELECT email, password_hash FROM users ORDER BY user_id;')
    rows = cur.fetchall()

print("=== Testing password='password' against all users ===")
for r in rows:
    row = dict(r)
    result = verify_password('password', row['password_hash'])
    fmt = row['password_hash'][:25]
    print(f"  {row['email']}: hash_prefix={fmt}... verify={result}")

db.close()
