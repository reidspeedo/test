# RoomBoard MVP - Testing Guide

This guide provides comprehensive testing instructions for the RoomBoard MVP.

## Prerequisites

- Docker and Docker Compose installed
- Ports 3000 and 5432 available
- curl or similar HTTP client for API testing

## Setup for Testing

```bash
# 1. Start the application
docker-compose up -d

# 2. Wait for services to be ready (about 10 seconds)
sleep 10

# 3. Run database migrations
docker-compose exec app npm run db:migrate

# 4. Verify app is running
curl http://localhost:3000/api/health
```

## Test Suite

### 1. Database Setup Tests

```bash
# Connect to database
docker-compose exec db psql -U user -d mvpdb

# Verify rooms table
SELECT * FROM rooms;
# Expected: 3 rooms (Conference Room A, B, C)

# Verify bookings table structure
\d bookings

# Exit psql
\q
```

### 2. API Endpoint Tests

#### Test GET /api/rooms

```bash
# Get all rooms (should show all free initially)
curl http://localhost:3000/api/rooms | jq

# Expected response:
# {
#   "rooms": [
#     {"id": 1, "name": "Conference Room A", "status": "free", "booking": null},
#     {"id": 2, "name": "Conference Room B", "status": "free", "booking": null},
#     {"id": 3, "name": "Conference Room C", "status": "free", "booking": null}
#   ]
# }
```

#### Test POST /api/rooms/:id/book

```bash
# Book Room 1
curl -X POST http://localhost:3000/api/rooms/1/book \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-session-123"}' | jq

# Expected response (201 Created):
# {
#   "success": true,
#   "booking": {
#     "id": 1,
#     "roomId": 1,
#     "startTime": "2025-01-09T...",
#     "endTime": "2025-01-09T...",  (1 hour later)
#     "isOwner": true
#   }
# }

# Try to book the same room again (should fail)
curl -X POST http://localhost:3000/api/rooms/1/book \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-session-456"}' | jq

# Expected response (409 Conflict):
# {
#   "error": "Room is already booked"
# }
```

#### Test GET /api/rooms/:id

```bash
# Get Room 1 status (should show booked)
curl -H "x-session-id: test-session-123" \
  http://localhost:3000/api/rooms/1 | jq

# Expected response:
# {
#   "id": 1,
#   "name": "Conference Room A",
#   "status": "booked",
#   "booking": {
#     "id": 1,
#     "startTime": "...",
#     "endTime": "...",
#     "isOwner": true
#   }
# }

# Same request with different session (should show isOwner: false)
curl -H "x-session-id: different-session" \
  http://localhost:3000/api/rooms/1 | jq
```

#### Test POST /api/rooms/:id/cancel

```bash
# Try to cancel with wrong session (should fail)
curl -X POST http://localhost:3000/api/rooms/1/cancel \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"wrong-session"}' | jq

# Expected response (403 Forbidden):
# {
#   "error": "You can only cancel your own bookings"
# }

# Cancel with correct session (should succeed)
curl -X POST http://localhost:3000/api/rooms/1/cancel \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-session-123"}' | jq

# Expected response (200 OK):
# {
#   "success": true,
#   "message": "Booking cancelled successfully"
# }

# Verify room is now free
curl http://localhost:3000/api/rooms/1 | jq
```

### 3. Frontend UI Tests

Open http://localhost:3000 in your browser.

#### Initial State Test
- [ ] Page loads without errors
- [ ] All three rooms are visible
- [ ] Each room shows "Free" status with green indicator
- [ ] Each room has "Book for 1 Hour" button
- [ ] Auto-refresh indicator visible at bottom

#### Single User Booking Flow
- [ ] Click "Book for 1 Hour" on Conference Room A
- [ ] Room A immediately changes to "Booked" with red indicator
- [ ] Room A shows end time (HH:MM format)
- [ ] Button changes to "Cancel Booking"
- [ ] Other rooms remain unaffected

#### Multi-User Scenario Test
1. **Window 1**: Book Conference Room A
2. **Open Window 2** (or incognito): Visit http://localhost:3000
3. **Verify in Window 2**: 
   - [ ] Room A shows "Booked"
   - [ ] Room A shows "Booked by Another User" (disabled button)
   - [ ] Cannot cancel the booking
4. **Window 1**: Click "Cancel Booking"
5. **Wait 5 seconds**
6. **Verify in Window 2**: 
   - [ ] Room A automatically updates to "Free"
   - [ ] "Book for 1 Hour" button appears

#### Real-Time Update Test
1. Book a room in one window
2. Open another window/tab
3. Within 5 seconds, verify the booking appears in the second window
4. Cancel in first window
5. Within 5 seconds, verify cancellation reflects in second window

#### Session Persistence Test
1. Book Conference Room B
2. Close the browser tab (not the entire browser)
3. Open a new tab and visit http://localhost:3000
4. Verify:
   - [ ] Room B still shows as "Booked"
   - [ ] "Cancel Booking" button is still available (session persisted)
5. Open incognito window
6. Verify:
   - [ ] Room B shows "Booked by Another User"
   - [ ] Different session, cannot cancel

#### Error Handling Test
1. Book Room A
2. Open browser DevTools, go to Network tab
3. Throttle network to "Slow 3G"
4. Try to book Room B
5. Verify:
   - [ ] Loading states handled gracefully
   - [ ] Errors shown as alerts
   - [ ] UI doesn't break

### 4. Auto-Expiry Test

This requires waiting or manual database manipulation.

#### Option A: Wait 1 Hour (Real Test)
1. Book a room
2. Wait 1 hour
3. Refresh the page
4. Verify:
   - [ ] Room automatically returns to "Free"
   - [ ] Booking no longer shown

#### Option B: Manual Database Test (Quick)
```bash
# Book a room first via UI or API
curl -X POST http://localhost:3000/api/rooms/1/book \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-session-123"}'

# Manually expire the booking
docker-compose exec db psql -U user -d mvpdb -c \
  "UPDATE bookings SET end_time = NOW() - INTERVAL '1 minute' WHERE room_id = 1;"

# Refresh the page or call API
curl http://localhost:3000/api/rooms/1 | jq

# Expected: Room should be "free" (booking cleaned up)
```

### 5. Conflict Prevention Test

```bash
# Book room 1 with session A
curl -X POST http://localhost:3000/api/rooms/1/book \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"session-A"}' 

# Simultaneously try to book with session B (should fail)
curl -X POST http://localhost:3000/api/rooms/1/book \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"session-B"}'

# Verify only one booking exists
docker-compose exec db psql -U user -d mvpdb -c \
  "SELECT * FROM bookings WHERE room_id = 1;"

# Expected: Only 1 row (no duplicate bookings)
```

### 6. Performance Test

```bash
# Book all three rooms rapidly
for i in 1 2 3; do
  curl -X POST http://localhost:3000/api/rooms/$i/book \
    -H "Content-Type: application/json" \
    -d "{\"sessionId\":\"session-$i\"}" &
done
wait

# Verify all bookings succeeded
curl http://localhost:3000/api/rooms | jq

# Expected: All 3 rooms should be booked
```

### 7. Edge Cases

#### Missing Session ID
```bash
curl -X POST http://localhost:3000/api/rooms/1/book \
  -H "Content-Type: application/json" \
  -d '{}'

# Expected: 400 Bad Request - "Session ID is required"
```

#### Invalid Room ID
```bash
curl http://localhost:3000/api/rooms/999 | jq

# Expected: 404 Not Found - "Room not found"
```

#### Cancel Non-Existent Booking
```bash
curl -X POST http://localhost:3000/api/rooms/2/cancel \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"any-session"}'

# Expected: 404 Not Found - "No active booking found"
```

## Cleanup After Testing

```bash
# Stop and remove everything
docker-compose down -v

# This removes:
# - All containers
# - All volumes (including database data)
# - Network
```

## Continuous Testing

For development, you can run these tests repeatedly:

```bash
# Reset database
docker-compose down -v
docker-compose up -d
sleep 10
docker-compose exec app npm run db:migrate

# Run your test suite here
```

## Known Test Limitations

1. **Auto-expiry**: Requires waiting 1 hour or manual DB manipulation
2. **Concurrent bookings**: Hard to test true race conditions without load testing tools
3. **Network failures**: Requires manual network throttling or proxy
4. **Browser storage**: localStorage testing requires real browser environment

## Success Criteria

All tests should pass with:
- ✅ No errors in browser console
- ✅ No API 500 errors
- ✅ All UI elements functioning correctly
- ✅ Real-time updates working within 5 seconds
- ✅ Session tracking persisting across page reloads
- ✅ Ownership validation preventing unauthorized cancellations
- ✅ Auto-expiry cleaning up old bookings

## Debugging Tips

```bash
# View app logs
docker-compose logs -f app

# View database logs
docker-compose logs -f db

# Check database state
docker-compose exec db psql -U user -d mvpdb -c "SELECT * FROM bookings;"

# Restart app without losing data
docker-compose restart app

# Check Next.js build
docker-compose exec app npm run build
```

## Automated Testing (Future)

For a production system, consider adding:
- Jest/Vitest for unit tests
- Playwright/Cypress for E2E tests
- API integration tests with supertest
- Load testing with k6 or Artillery
- CI/CD pipeline with GitHub Actions
