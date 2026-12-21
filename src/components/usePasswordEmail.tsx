'use client';

import { useState } from 'react';

export function usePasswordEmail() {
  const [receipt, setReceipt] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');

  function reset() {
    setCode('');
    setSent(false);
    setReceipt('');
  }

  async function submit(password: string) {
    const response = await fetch('/api/auth/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sent ? { action: 'save', password, code, receipt } : { action: 'send' }),
    });
    const result = await response.json();
    if (!response.ok) return { error: result.error || 'Please try again.' };
    if (result.sent) {
      setReceipt(result.receipt ?? '');
      setSent(true);
    }
    if (result.ok) reset();
    return { done: result.ok === true };
  }

  const field = sent && (
    <div className="space-y-2 sm:col-span-2">
      <label className="block text-sm font-medium text-text-primary">
        Email verification code
        <input required inputMode="numeric" pattern="[0-9]{6,10}" autoComplete="one-time-code"
          className="mt-2 h-11 w-full rounded-lg border border-border-strong bg-bg px-3 text-center font-mono tracking-widest text-text-primary"
          value={code} maxLength={10} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
      </label>
      <p role="status" className="text-sm text-text-secondary">Enter the one-time code sent to your account email. Never share it with anyone.</p>
      <button type="button" onClick={reset} className="text-sm underline">Start over</button>
    </div>
  );
  return { field, submit, label: sent ? 'Verify email and save password' : 'Send email code' };
}
