import sys
sys.path.append('C:\\Users\\nikhi\\FounderOS\\backend')
from fastapi.testclient import TestClient
from app.main import app
import json

client = TestClient(app)

# Use a dummy UUID (all zeros)
dummy_uuid = '00000000-0000-0000-0000-000000000000'

print('Action Engine Verification Report')
print('')

# Store Assets
print('Store Assets:')
try:
    resp = client.post('/api/v1/action-engine/store-assets', json={'app_id': dummy_uuid})
    print('Status:', resp.status_code)
    if resp.status_code == 200:
        print('Output:', json.dumps(resp.json(), indent=2))
        print('RESULT: SUCCESS')
    else:
        print('Output:', resp.text)
        print('RESULT: FAILED')
except Exception as e:
    print('Exception:', str(e))
    print('RESULT: FAILED')
print('')

# Release Notes
print('Release Notes:')
try:
    resp = client.post('/api/v1/action-engine/release-notes', json={'app_id': dummy_uuid})
    print('Status:', resp.status_code)
    if resp.status_code == 200:
        print('Output:', json.dumps(resp.json(), indent=2))
        print('RESULT: SUCCESS')
    else:
        print('Output:', resp.text)
        print('RESULT: FAILED')
except Exception as e:
    print('Exception:', str(e))
    print('RESULT: FAILED')
print('')

# Review Responses
print('Review Responses:')
try:
    resp = client.post('/api/v1/action-engine/review-responses', json={'app_id': dummy_uuid})
    print('Status:', resp.status_code)
    if resp.status_code == 200:
        print('Output:', json.dumps(resp.json(), indent=2))
        print('RESULT: SUCCESS')
    else:
        print('Output:', resp.text)
        print('RESULT: FAILED')
except Exception as e:
    print('Exception:', str(e))
    print('RESULT: FAILED')
print('')

# Launch Plan
print('Launch Plan:')
try:
    resp = client.post('/api/v1/action-engine/launch-plan', json={'app_id': dummy_uuid})
    print('Status:', resp.status_code)
    if resp.status_code == 200:
        print('Output:', json.dumps(resp.json(), indent=2))
        print('RESULT: SUCCESS')
    else:
        print('Output:', resp.text)
        print('RESULT: FAILED')
except Exception as e:
    print('Exception:', str(e))
    print('RESULT: FAILED')