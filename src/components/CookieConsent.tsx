'use client';

import { useCallback, useSyncExternalStore } from 'react';
import Link from 'next/link';

const STORAGE_KEY = 'f0undr_accounts_cookie_notice_v1';
const EVENT_NAME = 'f0undr-cookie-notice-change';
let memoryAcknowledged = false;

function subscribe(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(EVENT_NAME, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(EVENT_NAME, onStoreChange);
  };
}

function getSnapshot(): boolean {
  if (memoryAcknowledged) return false;
  try {
    return !localStorage.getItem(STORAGE_KEY);
  } catch {
    return true;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export function CookieConsent() {
  const visible = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const acknowledge = useCallback(() => {
    memoryAcknowledged = true;
    try {
      localStorage.setItem(STORAGE_KEY, 'acknowledged');
    } catch {
    }
    window.dispatchEvent(new Event(EVENT_NAME));
  }, []);

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie notice"
      className="fixed bottom-4 right-4 left-4 z-40 mx-auto max-w-sm sm:left-auto"
    >
      <div className="glass-surface rounded-xl p-4 space-y-3">
        <p className="text-xs leading-relaxed text-text-secondary">
          f0undr Accounts uses strictly necessary cookies for sign-in and session security. No ad or tracking cookies are used.{' '}
          <Link href="/cookie-policy" className="text-text-primary underline underline-offset-2 hover:text-accent">
            Cookie Policy
          </Link>
        </p>
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={acknowledge}
            className="rounded-lg border border-border-strong bg-bg-hover px-3 py-1.5 text-xs font-medium text-text-primary hover:border-text-secondary active:scale-[0.985] transition-standard"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
