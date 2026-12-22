import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Footer } from '@/components/Footer';
import { CookieConsent } from '@/components/CookieConsent';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://accounts.f0undrteam.site';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'f0undr Accounts | One login for everything f0undr',
    template: '%s | f0undr Accounts',
  },
  description:
    'Central identity, two-step security, device management, and OAuth single sign-on across the f0undr ecosystem.',
  openGraph: {
    type: 'website',
    siteName: 'f0undr Accounts',
    title: 'f0undr Accounts | One login for everything f0undr',
    description:
      'Central identity, two-step security, device management, and OAuth single sign-on across the f0undr ecosystem.',
    url: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('accounts-theme')||'dark'}catch{}"}}/></head>
      <body
        suppressHydrationWarning
        className="flex min-h-screen flex-col bg-bg text-text-primary antialiased selection:bg-accent-subtle selection:text-accent"
      >
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
        <CookieConsent />
      </body>
    </html>
  );
}
