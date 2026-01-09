import { NextResponse } from 'next/server'
import { query } from '@/lib/db'

/**
 * GET /api/rooms
 * Returns all rooms with their current booking status
 */
export async function GET(request) {
  try {
    // First, clean up expired bookings
    await query(
      'DELETE FROM bookings WHERE end_time < NOW()'
    )

    // Get all rooms
    const roomsResult = await query(
      'SELECT id, name FROM rooms ORDER BY id'
    )

    // Get current active bookings for all rooms
    const bookingsResult = await query(
      `SELECT 
        b.id,
        b.room_id,
        b.start_time,
        b.end_time,
        b.session_id
      FROM bookings b
      WHERE b.end_time > NOW()
      ORDER BY b.room_id, b.start_time`
    )

    // Get session_id from request (for checking ownership)
    const sessionId = request.headers.get('x-session-id')

    // Map rooms with their booking status
    const rooms = roomsResult.rows.map(room => {
      const currentBooking = bookingsResult.rows.find(
        b => b.room_id === room.id
      )

      if (currentBooking) {
        return {
          id: room.id,
          name: room.name,
          status: 'booked',
          booking: {
            id: currentBooking.id,
            startTime: currentBooking.start_time,
            endTime: currentBooking.end_time,
            isOwner: currentBooking.session_id === sessionId
          }
        }
      }

      return {
        id: room.id,
        name: room.name,
        status: 'free',
        booking: null
      }
    })

    return NextResponse.json({ rooms })
  } catch (error) {
    console.error('Error fetching rooms:', error)
    return NextResponse.json(
      { error: 'Failed to fetch rooms' },
      { status: 500 }
    )
  }
}
