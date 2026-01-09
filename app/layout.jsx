import './globals.css'

export const metadata = {
  title: 'RoomBoard - Meeting Room Booking',
  description: 'Quick and easy meeting room booking system',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}



