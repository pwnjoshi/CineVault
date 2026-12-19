import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import TelemetryHud from '@/components/TelemetryHud';
import { ClerkProvider } from '@clerk/nextjs';

const SITE_URL = 'https://cinevault.techsangi.com.np';
const SITE_TITLE = 'CineVault Studio by Tech Sangi - Archival Footage Sourcing & Rights Clearance';
const SITE_DESCRIPTION =
  'A Tech Sangi product. Search 50+ institutional film vaults, verify 17 U.S.C. § 105 public domain clearance, and export native cutlists directly to Premiere Pro and DaVinci Resolve.';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'CineVault Studio',
  description: SITE_DESCRIPTION,
  url: SITE_URL + '/',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Web',
  publisher: { '@type': 'Organization', name: 'Tech Sangi', url: 'https://techsangi.com.np' },
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'CineVault Studio',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: '/icon-192.png', width: 192, height: 192, alt: 'CineVault Studio logo' }],
  },
  twitter: {
    card: 'summary',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/icon-192.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const clerkPubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_ZmFpci10dXJrZXktNTAyNy5jbGVyay5hY2NvdW50cy5kZXYk';

  return (
    <ClerkProvider publishableKey={clerkPubKey} signInUrl="/sign-in" signUpUrl="/sign-up">
      <html lang="en" className="light" suppressHydrationWarning>
        <head>
          <script
            dangerouslySetInnerHTML={{
              __html: `
                try {
                  const t = localStorage.getItem('cinevault_theme');
                  if (t === 'dark') {
                    document.documentElement.classList.remove('light');
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                  }
                } catch (e) {}
              `,
            }}
          />
        </head>
        <body className="bg-slate-50 dark:bg-[#0b0c0e] text-slate-900 dark:text-slate-100 antialiased min-h-screen flex flex-col font-sans transition-colors duration-150">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
          <Header />
          <div className="flex-1">
            {children}
          </div>
          <TelemetryHud />
        </body>
      </html>
    </ClerkProvider>
  );
}
