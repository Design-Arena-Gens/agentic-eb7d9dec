import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Lip Sync AI with Body Motion',
  description: 'Real-time lip sync and body motion tracking',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
