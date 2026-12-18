import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { extractSessionIdFromAccessToken } from '@/lib/security';
import { Navbar } from '@/components/Navbar';
import { ProfileWorkspace } from '@/components/profile/ProfileWorkspace';
import type { DeviceSession } from '@/components/profile/DevicesCard';
import type { MfaFactorSummary } from '@/components/profile/TwoStepMfaCard';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login?next=/profile');
  }

  const [{ data: profile }, { data: sessionData }, { data: factorsData }, { data: aalData }, { data: sessionsRows }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('display_name, avatar_url, role')
        .eq('id', user.id)
        .single(),
      supabase.auth.getSession(),
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      supabase.rpc('get_my_sessions'),
    ]);

  const currentSessionId = extractSessionIdFromAccessToken(
    sessionData.session?.access_token
  );

  const initialFactors: MfaFactorSummary[] = (factorsData?.totp ?? []).map((f) => ({
    id: f.id,
    friendlyName: f.friendly_name || 'Authenticator App',
    status: f.status,
    createdAt: f.created_at,
  }));

  const initialSessions: DeviceSession[] = Array.isArray(sessionsRows)
    ? (sessionsRows as DeviceSession[])
    : [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar userEmail={user.email} isAdmin={profile?.role === 'admin'} />

      <main className="mx-auto w-full max-w-container flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-1">
          <h1 className="text-3xl font-medium tracking-tight text-text-primary">
            Account &amp; Security
          </h1>
          <p className="text-sm text-text-secondary">
            Manage your f0undr identity, password, two-step authenticator, and active devices
          </p>
        </div>

        <ProfileWorkspace
          userId={user.id}
          email={user.email ?? ''}
          emailVerified={Boolean(user.email_confirmed_at)}
          displayName={
            profile?.display_name ||
            (user.user_metadata?.display_name as string | undefined) ||
            user.email?.split('@')[0] ||
            'f0undr User'
          }
          avatarUrl={profile?.avatar_url ?? null}
          initialFactors={initialFactors}
          initialAal={aalData?.currentLevel ?? 'aal1'}
          initialSessions={initialSessions}
          currentSessionId={currentSessionId}
        />
      </main>
    </div>
  );
}
