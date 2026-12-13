import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import TelemetryHud from '@/components/TelemetryHud';
import { ClerkProvider, SignedIn } from '@clerk/nextjs';

export const metadata: Metadata = {
  title: 'CineVault Studio by Tech Sangi — Archival Ingest & Rights Clearance',
  description: 'A Tech Sangi product. Search 25 institutional film vaults, verify 17 U.S.C. § 105 public domain clearance, and export native cutlists directly to Premiere Pro and DaVinci Resolve.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const clerkPubKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_ZmFpci10dXJrZXktNTAyNy5jbGVyay5hY2NvdW50cy5kZXYk';

  return (
    <ClerkProvider publishableKey={clerkPubKey} signInUrl="/sign-in" signUpUrl="/sign-up">
      <html lang="en" className="dark" suppressHydrationWarning>
        <head>
          <script
            dangerouslySetInnerHTML={{
              __html: `
                try {
                  const t = localStorage.getItem('cinevault_theme');
                  if (t === 'light') {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                  } else {
                    document.documentElement.classList.remove('light');
                    document.documentElement.classList.add('dark');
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
          <SignedIn>
            <TelemetryHud />
          </SignedIn>
        </body>
      </html>
    </ClerkProvider>
  );
}
