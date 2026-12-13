import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import TelemetryHud from '@/components/TelemetryHud';
import { ClerkProvider } from '@clerk/nextjs';

export const metadata: Metadata = {
  title: 'CineVault Studio by Tech Sangi — Archival Ingest & Rights Clearance',
  description: 'A Tech Sangi product. Search 50+ institutional film vaults, verify 17 U.S.C. § 105 public domain clearance, and export native cutlists directly to Premiere Pro and DaVinci Resolve.',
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
