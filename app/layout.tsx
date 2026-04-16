import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { Providers } from '@/components/providers'
import './globals.css'

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: 'Revival — Dead stock & clearance marketplace',
  description:
    'Marketplace for verified dead stock and clearance inventory. Shop branded products from retailers you onboard.',
  keywords: ['dead stock', 'discount shopping', 'India marketplace', 'clearance sale', 'wholesale deals'],
  icons: {
    icon: '/images/revival-logo.png',
    apple: '/images/revival-logo.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#1a3a5c',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="overflow-x-hidden">
      <body
        className={`${inter.variable} font-sans antialiased overflow-x-hidden`}
      >
        <Providers>
          {children}
          <Toaster position="top-right" />
        </Providers>
        {process.env.NODE_ENV === 'production' ? <Analytics /> : null}
      </body>
    </html>
  )
}
