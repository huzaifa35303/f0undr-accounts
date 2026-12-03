import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';

export const dynamic = 'force-dynamic';

export default async function OAuthDemoPage() {
  let userEmail: string | null = null;
  let isAdmin = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      userEmail = user.email ?? null;
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      isAdmin = profile?.role === 'admin';
    }
  } catch {
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://YOUR_PROJECT_REF.supabase.co';
  const issuerUrl = `${supabaseUrl.replace(/\/$/, '')}/auth/v1`;

  const sampleSnippet = `import { startF0undrOAuthLogin } from '@/lib/f0undrOAuthClient';

<button
  onClick={() =>
    startF0undrOAuthLogin({
      issuerUrl: '${issuerUrl}',
      clientId: 'YOUR_REGISTERED_CLIENT_ID',
      redirectUri: 'https://your-app.f0undrteam.site/auth/callback',
      scopes: ['openid', 'profile', 'email'],
    })
  }
>
  Sign in with f0undr
</button>`;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userEmail={userEmail} isAdmin={isAdmin} />
      <main className="mx-auto w-full max-w-container flex-1 px-4 py-10 sm:px-6 space-y-8">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold tracking-tight text-text-primary">
            One login for everything f0undr
          </h1>
          <p className="text-sm text-text-secondary">
            Connect any future f0undr website, mobile app, or desktop client using Supabase OAuth 2.1 + PKCE.
          </p>
        </div>

        <section className="glass-surface rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-text-primary">
            OpenID Connect endpoints
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-xl border border-border-subtle bg-bg-subtle p-3.5 space-y-1">
              <p className="text-text-muted">Discovery URL</p>
              <p className="font-mono text-text-primary break-all">
                {issuerUrl}/.well-known/openid-configuration
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-subtle p-3.5 space-y-1">
              <p className="text-text-muted">Consent Page Route (this app)</p>
              <p className="font-mono text-text-primary break-all">/oauth/consent</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-subtle p-3.5 space-y-1">
              <p className="text-text-muted">Authorization Endpoint</p>
              <p className="font-mono text-text-primary break-all">{issuerUrl}/oauth/authorize</p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-bg-subtle p-3.5 space-y-1">
              <p className="text-text-muted">Token &amp; UserInfo Endpoints</p>
              <p className="font-mono text-text-primary break-all">
                {issuerUrl}/oauth/token · /oauth/userinfo
              </p>
            </div>
          </div>
        </section>

        <section className="glass-surface rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-text-primary">
            Drop-in &ldquo;Sign in with f0undr&rdquo; integration
          </h2>
          <p className="text-sm text-text-secondary">
            Register your client app under Supabase Dashboard → Authentication → OAuth Apps, then trigger PKCE sign-in with our helper in{' '}
            <code className="font-mono text-accent">src/lib/f0undrOAuthClient.ts</code>:
          </p>
          <pre className="overflow-x-auto rounded-xl border border-border-subtle bg-bg p-4 font-mono text-xs text-text-primary leading-relaxed">
            {sampleSnippet}
          </pre>
        </section>
      </main>
    </div>
  );
}
