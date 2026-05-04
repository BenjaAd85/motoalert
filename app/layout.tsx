import type { Metadata, Viewport } from 'next'
import { Space_Grotesk, Share_Tech_Mono } from 'next/font/google'
import './globals.css'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
})

const shareTechMono = Share_Tech_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-share-tech-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'MotoAlert',
  description: 'Tactical real-time hazard intelligence for riders',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MotoAlert',
  },
}

export const viewport: Viewport = {
  themeColor: '#0D0C08',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`dark ${spaceGrotesk.variable} ${shareTechMono.variable}`}>
      <body className="bg-hud-bg text-hud-text font-hud antialiased">{children}</body>
    </html>
  )
}
