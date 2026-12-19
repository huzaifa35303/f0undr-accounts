import { readFields } from '@/lib/requestBody';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const body = await readFields(request, { confirmation: 'string' });
    if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    if (body.confirmation !== 'DELETE') {
      return NextResponse.json(
        { error: 'Type DELETE to permanently delete your f0undr Account.' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (!aal) {
      return NextResponse.json({ error: 'Could not verify your session.' }, { status: 503 });
    }
    if (aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') {
      return NextResponse.json(
        {
          error:
            'Two-step verification (AAL2) is required before deleting your account. Verify your authenticator code first.',
          code: 'mfa_required',
        },
        { status: 403 }
      );
    }

    const admin = createAdminClient();

    const { data: files } = await admin.storage.from('avatars').list(user.id);
    if (files && files.length > 0) {
      const paths = files.map((file) => `${user.id}/${file.name}`);
      await admin.storage.from('avatars').remove(paths);
    }

    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) {
      return NextResponse.json(
        { error: deleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error && /Missing NEXT_PUBLIC_SUPABASE|SUPABASE_SERVICE_ROLE_KEY/i.test(err.message)
        ? 'Server credentials are not configured yet.'
        : 'Failed to delete account.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
