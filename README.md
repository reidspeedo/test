# RoomBoard MVP

A simple, single-page web app for real-time meeting room booking. Book or cancel meeting rooms with a single click - no login required.

## 🎯 What is RoomBoard?

RoomBoard displays real-time availability of three meeting rooms and allows office staff to book or cancel bookings instantly without dealing with calendars or authentication. Each booking is for exactly 1 hour and automatically expires.

## ✨ Features

- **Real-time Status**: See all rooms and their availability at a glance
- **One-Click Booking**: Book any free room for 1 hour with a single click
- **Session-Based Ownership**: Cancel only your own bookings (tracked via browser session)
- **Auto-Expiry**: Bookings automatically expire after 1 hour
- **No Authentication**: No login or user accounts required
- **Conflict Prevention**: Can't double-book rooms
- **Live Updates**: Status updates every 5 seconds for all users

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose installed
- Port 3000 and 5432 available

### Setup and Run

```bash
# 1. Clone the repository (if not already done)
git clone <repo-url>
cd <repo-directory>

# 2. Start the application with Docker
docker-compose up

# 3. Run database migrations (in another terminal)
docker-compose exec app npm run db:migrate

# 4. Visit http://localhost:3000
```

That's it! The app should now be running with three conference rooms ready to book.

## 📖 How to Use

1. **View Room Status**: Open http://localhost:3000 to see all three rooms
   - Green indicator = Room is Free
   - Red indicator = Room is Booked (with end time displayed)

2. **Book a Room**: Click "Book for 1 Hour" on any free room
   - Room is instantly reserved for exactly 1 hour from now
   - You'll see a "Cancel Booking" button

3. **Cancel a Booking**: Click "Cancel Booking" on rooms you've booked
   - Only you can cancel your own bookings
   - Other users will see "Booked by Another User"

4. **Real-Time Updates**: The page auto-refreshes every 5 seconds
   - See bookings made by other users in real-time
   - Expired bookings are automatically cleaned up

## 🏗️ Architecture

### Tech Stack

- **Frontend**: Next.js 14 (React) with App Router
- **Backend**: Next.js API Routes (Node.js)
- **Database**: PostgreSQL 15
- **Session Tracking**: Browser localStorage (no server-side sessions)
- **Real-time**: Client-side polling (every 5 seconds)
- **Styling**: Tailwind CSS

### Data Model

**rooms**
- `id`: Primary key
- `name`: Room name (unique)

**bookings**
- `id`: Primary key
- `room_id`: Foreign key to rooms
- `start_time`: When booking starts
- `end_time`: When booking expires (1 hour after start)
- `session_id`: Browser session identifier for ownership

### API Endpoints

- `GET /api/rooms` - List all rooms with current status
- `GET /api/rooms/:roomId` - Get single room status
- `POST /api/rooms/:roomId/book` - Book a room (body: `{ sessionId }`)
- `POST /api/rooms/:roomId/cancel` - Cancel booking (body: `{ sessionId }`)

## 🔧 Development

### Local Development (without Docker)

```bash
# Install dependencies
npm install

# Start PostgreSQL (use Docker for DB only)
docker-compose up db

# Set DATABASE_URL in .env
echo "DATABASE_URL=postgresql://user:pass@localhost:5432/mvpdb" > .env

# Run migrations
npm run db:migrate

# Start dev server
npm run dev
```

### Database Access

```bash
# Connect to database
docker-compose exec db psql -U user -d mvpdb

# View rooms
SELECT * FROM rooms;

# View active bookings
SELECT * FROM bookings WHERE end_time > NOW();
```

### Project Structure

```
├── app/
│   ├── api/
│   │   └── rooms/              # API endpoints
│   │       ├── route.js        # GET /api/rooms
│   │       └── [roomId]/
│   │           ├── route.js    # GET /api/rooms/:id
│   │           ├── book/       # POST /api/rooms/:id/book
│   │           └── cancel/     # POST /api/rooms/:id/cancel
│   ├── page.jsx                # Main RoomBoard dashboard
│   ├── layout.jsx              # Root layout
│   └── globals.css             # Global styles
├── lib/
│   └── db.js                   # PostgreSQL connection
├── prisma/
│   └── migrations/
│       └── 001_initial.sql     # Database schema + seed data
├── docker-compose.yml          # Docker configuration
└── package.json                # Dependencies
```

## 🧪 Testing the Application

### Manual Test Checklist

1. **Initial State**
   - [ ] All three rooms visible on load
   - [ ] All rooms show "Free" status
   - [ ] Each free room has "Book for 1 Hour" button

2. **Booking Flow**
   - [ ] Click "Book for 1 Hour" on Room A
   - [ ] Room A immediately shows "Booked" with end time
   - [ ] "Cancel Booking" button appears for Room A
   - [ ] Open incognito window, verify Room A shows "Booked by Another User"

3. **Cancellation Flow**
   - [ ] Click "Cancel Booking" on Room A
   - [ ] Room A immediately shows "Free" status
   - [ ] "Book for 1 Hour" button reappears

4. **Conflict Prevention**
   - [ ] Book Room B
   - [ ] Try to book Room B again (in incognito) - should fail with error

5. **Auto-Expiry** (requires waiting)
   - [ ] Book a room
   - [ ] Wait 1 hour (or manually update database)
   - [ ] Verify room automatically returns to "Free" status

6. **Real-Time Updates**
   - [ ] Open app in two browser windows
   - [ ] Book a room in window 1
   - [ ] Within 5 seconds, verify window 2 shows the booking

### Quick API Tests

```bash
# Get all rooms
curl http://localhost:3000/api/rooms

# Book a room (replace with your session ID)
curl -X POST http://localhost:3000/api/rooms/1/book \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-session-123"}'

# Cancel a booking
curl -X POST http://localhost:3000/api/rooms/1/cancel \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-session-123"}'
```

## 🐳 Docker Commands

```bash
# Start everything
docker-compose up

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop everything
docker-compose down

# Reset database (remove all data)
docker-compose down -v
docker-compose up

# Rebuild containers
docker-compose build --no-cache
```

## 📝 Configuration

### Environment Variables

Create a `.env` file (optional for Docker, uses defaults):

```env
DATABASE_URL=postgresql://user:pass@db:5432/mvpdb
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Customization

**Change room names**: Edit `prisma/migrations/001_initial.sql` before running migrations

**Change booking duration**: Edit `app/api/rooms/[roomId]/book/route.js` (line with `60 * 60 * 1000`)

**Change polling interval**: Edit `app/page.jsx` (line with `setInterval(fetchRooms, 5000)`)

## ⚠️ Known Limitations

This is an MVP with intentional limitations:

- **No user accounts** - Anyone can book, tracked only by browser session
- **Fixed 1-hour duration** - Cannot customize booking length
- **No calendar view** - Only shows current moment
- **No notifications** - No email or push notifications
- **No recurrence** - Cannot book recurring meetings
- **Session-based tracking** - Clearing browser data loses booking ownership
- **Single location** - Assumes all rooms are in same location
- **No booking history** - Past bookings are deleted

## 🔒 Security Notes

- This MVP uses client-generated session IDs stored in localStorage
- Session IDs are not cryptographically secure
- No rate limiting implemented
- For production use, add proper authentication and authorization

## 🚢 Deployment

For production deployment:

1. Use a managed PostgreSQL service (AWS RDS, Supabase, etc.)
2. Deploy Next.js app to Vercel, Netlify, or similar
3. Set `DATABASE_URL` environment variable
4. Run migrations on production database
5. Consider adding authentication for production use

## 📄 License

MIT

## 🤝 Contributing

This is an MVP. Feel free to fork and extend!

## 📞 Support

For issues or questions, please open a GitHub issue.
