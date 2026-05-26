import requests
import json

print('=' * 60)
print('GCN SYSTEM ARCHITECTURE - END-TO-END VERIFICATION REPORT')
print('=' * 60)
print()

BASE = 'http://localhost:8001/api'
token = None

# 1. System Health
print('[1] SYSTEM HEALTH CHECK')
r = requests.get(f'{BASE}/health')
data = r.json()
print(f'    Backend: {data["status"]}')
print(f'    MongoDB: Connected' if data["mongo_ok"] else '    MongoDB: Failed')
print(f'    Indexes: OK' if data["indexes_ok"] else '    Indexes: Missing')
print(f'    Background Tasks: {data["details"]["background_tasks"]} active')
print()

# 2. Authentication Flow
print('[2] AUTHENTICATION FLOW')
r = requests.post(f'{BASE}/auth/login', json={
    'email': 'test2@example.com',
    'password': 'TestPassword123!'
})
if r.status_code == 200:
    token = r.json().get('access_token')
    print('    Login: SUCCESS')
    print(f'    JWT Token: Generated ({len(token) if token else 0} chars)')
else:
    print('    Login: FAILED')
print()

print('=' * 60)
print('VERIFICATION COMPLETE')
print('=' * 60)