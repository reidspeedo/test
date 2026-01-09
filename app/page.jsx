'use client'

import { useState, useEffect } from 'react'

export default function RoomBoard() {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sessionId, setSessionId] = useState(null)

  // Initialize or retrieve session ID from localStorage
  useEffect(() => {
    let id = localStorage.getItem('roomboard-session-id')
    if (!id) {
      // Generate a new UUID-like session ID
      id = 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
      localStorage.setItem('roomboard-session-id', id)
    }
    setSessionId(id)
  }, [])

  // Fetch rooms data
  const fetchRooms = async () => {
    if (!sessionId) return

    try {
      const response = await fetch('/api/rooms', {
        headers: {
          'x-session-id': sessionId
        }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch rooms')
      }

      const data = await response.json()
      setRooms(data.rooms)
      setError(null)
    } catch (err) {
      console.error('Error fetching rooms:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Initial fetch and polling setup
  useEffect(() => {
    if (!sessionId) return

    fetchRooms()

    // Poll every 5 seconds for real-time updates
    const interval = setInterval(fetchRooms, 5000)

    return () => clearInterval(interval)
  }, [sessionId])

  // Book a room
  const handleBook = async (roomId) => {
    try {
      const response = await fetch(`/api/rooms/${roomId}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId })
      })

      const data = await response.json()

      if (!response.ok) {
        alert(data.error || 'Failed to book room')
        return
      }

      // Immediately refresh to show the booking
      fetchRooms()
    } catch (err) {
      console.error('Error booking room:', err)
      alert('Failed to book room')
    }
  }

  // Cancel a booking
  const handleCancel = async (roomId) => {
    try {
      const response = await fetch(`/api/rooms/${roomId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId })
      })

      const data = await response.json()

      if (!response.ok) {
        alert(data.error || 'Failed to cancel booking')
        return
      }

      // Immediately refresh to show the cancellation
      fetchRooms()
    } catch (err) {
      console.error('Error cancelling booking:', err)
      alert('Failed to cancel booking')
    }
  }

  // Format time for display
  const formatTime = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl text-gray-600">Loading RoomBoard...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            RoomBoard
          </h1>
          <p className="text-gray-600">
            Quick meeting room booking - Default 1 hour duration
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {/* Rooms grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rooms.map(room => (
            <div
              key={room.id}
              className={`bg-white rounded-lg shadow-md p-6 border-2 transition-all ${
                room.status === 'free'
                  ? 'border-green-200 hover:shadow-lg'
                  : 'border-red-200'
              }`}
            >
              {/* Room name */}
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                {room.name}
              </h2>

              {/* Status */}
              <div className="mb-6">
                {room.status === 'free' ? (
                  <div className="flex items-center text-green-600">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                    <span className="text-lg font-medium">Free</span>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center text-red-600 mb-1">
                      <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                      <span className="text-lg font-medium">Booked</span>
                    </div>
                    <p className="text-sm text-gray-600 ml-5">
                      Until {formatTime(room.booking.endTime)}
                    </p>
                  </div>
                )}
              </div>

              {/* Action button */}
              <div>
                {room.status === 'free' ? (
                  <button
                    onClick={() => handleBook(room.id)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
                  >
                    Book for 1 Hour
                  </button>
                ) : room.booking?.isOwner ? (
                  <button
                    onClick={() => handleCancel(room.id)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
                  >
                    Cancel Booking
                  </button>
                ) : (
                  <div className="w-full bg-gray-100 text-gray-500 font-medium py-3 px-4 rounded-lg text-center">
                    Booked by Another User
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Auto-refresh indicator */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Auto-refreshing every 5 seconds</p>
        </div>
      </div>
    </div>
  )
}
