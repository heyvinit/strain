import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk, Space_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import TapFeedback from '@/components/TapFeedback'
import { Toaster } from '@/components/base/toast/toast'
import '@/styles/globals.css'
import '@/styles/brand.css'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', axes: ['opsz'] })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk' })
const spaceMono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-mono' })

export const metadata: Metadata = {
  metadataBase: new URL('https://myrace.fyi'),
  title: 'myrace.fyi: one link for every race',
  description: 'Your next race, personal bests, official results and links on one page for your bio.',
  openGraph: { siteName: 'myrace.fyi', type: 'website' },
  twitter: { card: 'summary_large_image' },
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.png',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Myrace',
  },
  formatDetection: { telephone: false, date: false, address: false, email: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} ${spaceMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')` }} />
      </head>
      <body className="antialiased">
        <TapFeedback />
        {children}
        <Toaster position="bottom-center" duration={2500} />
        <Analytics />
      </body>
    </html>
  )
}
