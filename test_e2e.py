import requests
import json

print('=== END-TO-END SYSTEM VERIFICATION ===')
print()

# 1. Health Check
print('1. Health Endpoint Test:')
r = requests.get('http://localhost:8001/api/health')
data = r.json()
print(f'   status: {data["status"]}')
print(f'   mongo: {data["mongo_ok"]}')
print(f'   indexes: {data["indexes_ok"]}')
print(f'   queues: {data["queues_running"]}')
print()

# 2. Auth Endpoints
print('2. Auth System Test:')
try:
    r = requests.post('http://localhost:8001/api/auth/register', json={
        'email': 'test@test.com',
        'password': 'testpass123',
        'full_name': 'Test User'
    })
    print(f'   register response: {r.status_code}')
except Exception as e:
    print(f'   register error: {str(e)[:50]}')
print()

# 3. Council Rooms
print('3. Council Rooms Test:')
try:
    r = requests.get('http://localhost:8001/api/council-rooms/')
    print(f'   council rooms list: {r.status_code}')
except Exception as e:
    print(f'   council rooms error: {str(e)[:50]}')
print()

# 4. Security Headers
print('4. Security Headers:')
r = requests.get('http://localhost:8001/api/health')
for k in ['X-Frame-Options', 'X-Content-Type-Options', 'X-XSS-Protection']:
    if k in r.headers:
        print(f'   {k}: {r.headers[k]}')
print()

# 5. Rate Limiting Test
print('5. Rate Limiting Test:')
for i in range(110):
    r = requests.get('http://localhost:8001/api/health')
    if r.status_code == 429:
        print(f'   Rate limited at request {i+1}')
        break
else:
    print('   No rate limiting (within threshold)')
print()

print('=== VERIFICATION COMPLETE ===')