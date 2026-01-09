import { NextResponse } from 'next/server'
import { query } from '@/lib/db'

/**
 * POST /api/rooms/:roomId/cancel
 * Cancel a booking (only by the user who created it)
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

    // Find current booking for this room
    const bookingResult = await query(
      `SELECT id, session_id FROM bookings 
       WHERE room_id = $1 AND end_time > NOW()
       LIMIT 1`,
      [roomId]
    )

    if (bookingResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'No active booking found for this room' },
        { status: 404 }
      )
    }

    const booking = bookingResult.rows[0]

    // Check if the session_id matches (ownership verification)
    if (booking.session_id !== sessionId) {
      return NextResponse.json(
        { error: 'You can only cancel your own bookings' },
        { status: 403 }
      )
    }

    // Delete the booking
    await query(
      'DELETE FROM bookings WHERE id = $1',
      [booking.id]
    )

    return NextResponse.json({
      success: true,
      message: 'Booking cancelled successfully'
    })
  } catch (error) {
    console.error('Error cancelling booking:', error)
    return NextResponse.json(
      { error: 'Failed to cancel booking' },
      { status: 500 }
    )
  }
}
