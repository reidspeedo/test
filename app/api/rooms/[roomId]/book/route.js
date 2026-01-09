import { NextResponse } from 'next/server'
import { query } from '@/lib/db'

/**
 * POST /api/rooms/:roomId/book
 * Book a room for 1 hour from now
 */
export async function POST(request, { params }) {
  try {
    const { roomId } = params
    const body = await request.json()
    const { sessionId } = body

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      )
    }

    // Clean up expired bookings
    await query('DELETE FROM bookings WHERE end_time < NOW()')

    // Check if room exists
    const roomResult = await query(
      'SELECT id, name FROM rooms WHERE id = $1',
      [roomId]
    )

    if (roomResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Room not found' },
        { status: 404 }
      )
    }

    // Check if room is already booked
    const existingBooking = await query(
      `SELECT id FROM bookings 
       WHERE room_id = $1 AND end_time > NOW()
       LIMIT 1`,
      [roomId]
    )

    if (existingBooking.rows.length > 0) {
      return NextResponse.json(
        { error: 'Room is already booked' },
        { status: 409 }
      )
    }

    // Create booking for 1 hour from now
    const startTime = new Date()
    const endTime = new Date(startTime.getTime() + 60 * 60 * 1000) // +1 hour

    const bookingResult = await query(
      `INSERT INTO bookings (room_id, start_time, end_time, session_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, room_id, start_time, end_time, session_id`,
      [roomId, startTime, endTime, sessionId]
    )

    const booking = bookingResult.rows[0]

    return NextResponse.json({
      success: true,
      booking: {
        id: booking.id,
        roomId: booking.room_id,
        startTime: booking.start_time,
        endTime: booking.end_time,
        isOwner: true
      }
    }, { status: 201 })
  } catch (error) {
    console.error('Error booking room:', error)
    return NextResponse.json(
      { error: 'Failed to book room' },
      { status: 500 }
    )
  }
}
