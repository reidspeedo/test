import { NextResponse } from 'next/server'
import { query } from '@/lib/db'

/**
 * GET /api/rooms/:roomId
 * Returns a single room with its current booking status
 */
export async function GET(request, { params }) {
  try {
    const { roomId } = params

    // Clean up expired bookings
    await query('DELETE FROM bookings WHERE end_time < NOW()')

    // Get room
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

    const room = roomResult.rows[0]

    // Get current booking
    const bookingResult = await query(
      `SELECT id, start_time, end_time, session_id 
       FROM bookings 
       WHERE room_id = $1 AND end_time > NOW()
       ORDER BY start_time
       LIMIT 1`,
      [roomId]
    )

    const sessionId = request.headers.get('x-session-id')

    if (bookingResult.rows.length > 0) {
      const booking = bookingResult.rows[0]
      return NextResponse.json({
        id: room.id,
        name: room.name,
        status: 'booked',
        booking: {
          id: booking.id,
          startTime: booking.start_time,
          endTime: booking.end_time,
          isOwner: booking.session_id === sessionId
        }
      })
    }

    return NextResponse.json({
      id: room.id,
      name: room.name,
      status: 'free',
      booking: null
    })
  } catch (error) {
    console.error('Error fetching room:', error)
    return NextResponse.json(
      { error: 'Failed to fetch room' },
      { status: 500 }
    )
  }
}
