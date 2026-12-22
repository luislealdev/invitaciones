import type { Metadata, Viewport } from 'next'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: 'Invitta.Link | Crea tu invitación de cumpleaños perfecta en minutos',
  description: 'Diseños increíbles para tus fiestas inolvidables. Tipografía de globos plateados, guestbook interactivo, música en vivo y confirmación RSVP.',
  keywords: ['invitaciones cumpleaños', 'birthday invitation', 'invitaciones digitales', 'invitaciones aesthetic'],
  authors: [{ name: 'Invitta.Link' }],
  manifest: '/logo/site.webmanifest',
  appleWebApp: {
    title: 'Invitta.Link',
  },
  icons: {
    icon: [
      {
        url: '/logo/favicon-96x96.png',
        sizes: '96x96',
        type: 'image/png',
      },
      {
        url: '/logo/favicon.ico',
        sizes: 'any',
      },
    ],
    shortcut: '/logo/favicon.ico',
    apple: [
      {
        url: '/logo/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
}

export const viewport: Viewport = {
  themeColor: '#e8e7d2',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className="scrollbar-auto">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700;800&family=Outfit:wght@300;400;500;600;700;800;900&family=Playfair+Display:ital,wght@0,500;0,700;0,900;1,600;1,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-background text-foreground">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
