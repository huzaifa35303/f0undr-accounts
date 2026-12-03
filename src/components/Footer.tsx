import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-border-subtle bg-bg/80">
      <div className="mx-auto flex max-w-container flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-text-secondary sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-text-primary">f0undr Studio</span>
          <a
            href="mailto:huzaifa.f0undr@gmail.com"
            className="hover:text-text-primary transition-standard"
          >
            huzaifa.f0undr@gmail.com
          </a>
        </div>

        <nav className="flex flex-wrap items-center gap-4" aria-label="Footer">
          <Link href="/privacy" className="hover:text-text-primary transition-standard">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-text-primary transition-standard">
            Terms
          </Link>
          <Link href="/cookie-policy" className="hover:text-text-primary transition-standard">
            Cookies
          </Link>
          <Link href="/oauth/demo" className="hover:text-text-primary transition-standard">
            OAuth SDK
          </Link>
          <Link href="/reports" className="hover:text-text-primary transition-standard">
            Report an issue
          </Link>
        </nav>
      </div>
    </footer>
  );
}
