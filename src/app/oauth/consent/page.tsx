'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, LockKeyhole, ShieldAlert } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { createClient } from '@/lib/supabase/client';

interface ConsentDetails {
  authorizationId: string;
  clientName: string;
  clientId: string;
  redirectUri: string;
  scopes: string[];
  userEmail: string;
}

const SCOPE_LABELS: Record<string, string> = {
  openid: 'Verify your f0undr Account identity',
  profile: 'Read your display name and profile photo',
  email: 'Read your account email address',
  offline_access: 'Stay signed in across sessions',
};

function OAuthConsentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const authorizationId = searchParams.get('authorization_id');

  const [details, setDetails] = useState<ConsentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadConsent() {
      if (!authorizationId) {
        if (active) {
          setError('Missing authorization_id in URL.');
          setLoading(false);
        }
        return;
      }

      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          const returnTo = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
          router.replace(`/login?next=${encodeURIComponent(returnTo)}`);
          return;
        }

        const { data, error: detailsErr } =
          await supabase.auth.oauth.getAuthorizationDetails(authorizationId);

        if (!active) return;

        if (detailsErr || !data) {
          setError(
            detailsErr?.message ||
              'Could not load OAuth authorization request. Make sure OAuth 2.1 Server is enabled in Supabase Auth.'
          );
          setLoading(false);
          return;
        }

        if ('redirect_url' in data && data.redirect_url) {
          window.location.href = data.redirect_url;
          return;
        }

        if ('authorization_id' in data) {
          const scopes = (data.scope || 'openid profile email')
            .split(/\s+/)
            .filter(Boolean);

          setDetails({
            authorizationId: data.authorization_id,
            clientName: data.client.name || 'f0undr Connected App',
            clientId: data.client.id,
            redirectUri: data.redirect_uri,
            scopes,
            userEmail: data.user?.email || user.email || '',
          });
        }

        setLoading(false);
      } catch {
        if (active) {
          setError('Unable to reach Supabase OAuth server.');
          setLoading(false);
        }
      }
    }

    loadConsent();
    return () => {
      active = false;
    };
  }, [authorizationId, router]);

  async function handleDecision(approve: boolean) {
    if (!details) return;
    setError(null);
    setSubmitting(true);

    try {
      const supabase = createClient();
      const result = approve
        ? await supabase.auth.oauth.approveAuthorization(details.authorizationId, {
            skipBrowserRedirect: true,
          })
        : await supabase.auth.oauth.denyAuthorization(details.authorizationId, {
            skipBrowserRedirect: true,
          });

      if (result.error || !result.data?.redirect_url) {
        setError(result.error?.message || 'Could not complete authorization decision.');
        setSubmitting(false);
        return;
      }

      window.location.href = result.data.redirect_url;
    } catch {
      setError('Failed to process OAuth consent.');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className="glass-surface rounded-2xl p-6 sm:p-8 space-y-6">
        {loading ? (
          <p className="text-sm text-text-secondary">Checking authorization request...</p>
        ) : error ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 text-danger">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <h1 className="text-lg font-semibold">Authorization error</h1>
            </div>
            <p className="text-sm text-text-secondary">{error}</p>
            <Link
              href="/profile"
              className="inline-block rounded-xl border border-border-strong bg-bg-subtle px-4 py-2 text-sm font-medium text-text-primary hover:bg-bg-hover transition-standard"
            >
              Return to profile
            </Link>
          </div>
        ) : details ? (
          <>
            <div className="space-y-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent/40 bg-accent-subtle text-accent">
                <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-semibold text-text-primary">
                Sign in to {details.clientName}
              </h1>
              <p className="text-sm text-text-secondary">
                Signed in as <strong className="text-text-primary">{details.userEmail}</strong>
              </p>
            </div>

            <div className="rounded-xl border border-border-subtle bg-bg-subtle p-4 space-y-3">
              <p className="text-xs font-medium text-text-secondary">
                {details.clientName} is requesting permission to:
              </p>
              <ul className="space-y-2">
                {details.scopes.map((scope) => (
                  <li key={scope} className="flex items-start gap-2 text-sm text-text-primary">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{SCOPE_LABELS[scope] || `Access scope: ${scope}`}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-text-muted break-all">
              Redirect destination: <span className="font-mono">{details.redirectUri}</span>
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleDecision(false)}
                disabled={submitting}
                className="rounded-xl border border-border-strong bg-bg-subtle px-4 py-2.5 text-sm font-medium text-text-primary hover:bg-bg-hover disabled:opacity-50 transition-standard"
              >
                Deny
              </button>
              <button
                type="button"
                onClick={() => handleDecision(true)}
                disabled={submitting}
                className="rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-bg hover:opacity-90 disabled:opacity-50 transition-standard"
              >
                {submitting ? 'Authorizing...' : 'Allow access'}
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default function OAuthConsentPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center">
        <Suspense fallback={<div className="text-sm text-text-secondary">Loading...</div>}>
          <OAuthConsentContent />
        </Suspense>
      </main>
    </div>
  );
}
