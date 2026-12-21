# f0undr Accounts

Central identity, authentication, two-step security, device management, OAuth 2.1 single sign-on, and admin triage for the **f0undr** ecosystem.

## Architecture Overview

- **Identity & Auth**: Supabase Auth (GoTrue) handles password hashing (bcrypt/Argon2), email verification, password reset links, Google OAuth, TOTP Authenticator MFA (`aal1` → `aal2`), and active sessions (`auth.sessions`).
- **One Login for Everything**: Supabase OAuth 2.1 Server + `/oauth/consent` turns your f0undr Accounts project into a standards-compliant OpenID Connect / OAuth 2.1 Identity Provider (`Sign in with f0undr`).
- **Security & Data Minimization**:
  - Only `id`, `display_name`, `avatar_url`, and `role` are stored in `public.profiles`.
  - Passwords are never stored in `public.*` tables and never visible to admins.
  - Database-backed rate limiting (`/api/auth/login` + `login_attempts`) locks out after 5 failed attempts in 15 minutes using HMAC-SHA256 hashed identifiers (no plaintext IPs or emails in rate-limit logs).
  - Row Level Security (RLS) enforces user isolation and admin-only report triage.

---

## Step-by-Step Setup

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project (e.g., `f0undr-accounts`).
2. Copy from **Project Settings → API**:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` (or Publishable key) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` (keep secret, server-only) → `SUPABASE_SERVICE_ROLE_KEY`

### 2. Run the Database & Storage Migration
1. Open **SQL Editor** in your Supabase Dashboard.
2. Paste and run the entire contents of `supabase/migrations/001_f0undr_accounts.sql`.
   - Creates `public.profiles`, `public.reports`, `public.login_attempts`
   - Enables RLS and anti-role-escalation triggers
   - Creates `get_my_sessions()`, `revoke_my_session()`, `get_admin_dashboard_stats()`, and rate-limit RPCs
   - Creates the `avatars` storage bucket with 2 MB image-only policies

### 3. Configure Supabase Authentication Settings
In **Supabase Dashboard → Authentication**:

1. **URL Configuration**:
   - **Site URL**: `http://localhost:3005` (or `https://accounts.f0undrteam.site` in production)
   - **Redirect URLs**:
     - `http://localhost:3005/auth/callback`
     - `http://localhost:3005/auth/confirm`
     - `https://accounts.f0undrteam.site/auth/callback`
     - `https://accounts.f0undrteam.site/auth/confirm`
2. **Providers → Email**:
   - Enable Email provider and **Confirm email** (for email checking on signup).
   - Enable **Double confirm email changes**.
   - Set minimum password length to **10** with uppercase, lowercase, and digits.
3. **Providers → Google (Optional)**:
   - Create OAuth 2.0 Web credentials in Google Cloud Console with authorized redirect URI:
     `https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback`
   - Toggle **Google** on in Supabase and paste the Client ID & Secret.
4. **MFA (Two-Step Login)**:
   - Under **Authentication → Multi-Factor**, enable **TOTP (App Authenticator)**.
5. **Rate Limits**:
   - Under **Authentication → Rate Limits**, keep strict limits on sign-ins, sign-ups, and token verifications (alongside our Postgres lockout in `/api/auth/login`).
6. **OAuth 2.1 Server ("One login for everything")**:
   - Go to **Authentication → OAuth Server** and enable it.
   - Set **Authorization Path / URL** to `http://localhost:3005/oauth/consent` (or `https://accounts.f0undrteam.site/oauth/consent` in production).

### 4. Configure Environment Variables & Run Locally
Copy `.env.example` to `.env.local`, then fill in the Supabase credentials and `NEXT_PUBLIC_SITE_URL`. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only and set `RATE_LIMIT_SALT` to a random secret of at least 32 characters for hashing login rate-limit identifiers.

```bash
cd f0undr-accounts
cp .env.example .env.local
npm install
npm run dev
```
Open `http://localhost:3005`.

### 5. Promote Your First Admin Account
1. Sign up on `http://localhost:3005/signup` and verify your email.
2. In **Supabase Dashboard → SQL Editor**, promote your user to `admin`:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = (
     select id from auth.users where email = 'you@example.com'
   );
   ```
3. Visit `http://localhost:3005/admin` to see user counts and manage reports.

### 6. Connect Future f0undr Apps ("Sign in with f0undr")
1. In **Supabase Dashboard → Authentication → OAuth Apps**, click **Add a new client**.
2. Enter your app's name (e.g., `f0undr Store`, `f0undr Order`, `f0undr AI`) and its callback URL (e.g., `https://store.f0undrteam.site/auth/f0undr/callback`).
3. Use `Public` (PKCE) for SPAs/mobile apps, or `Confidential` for server backends.
4. Copy `src/lib/f0undrOAuthClient.ts` and `src/components/SignInWithF0undrButton.tsx` into your new app (or inspect `/oauth/demo` for endpoints).

## Workspace browser clients

Register a separate public PKCE client for each deployment. Use its exact origin plus /foundr-account.html as the redirect URL. From this directory run the following with real public settings for each sibling folder (Main Web, Creator Ai, f0undr-store, f0undr-order, f0undr Ai).

    node configure-client.mjs "Main Web" https://PROJECT.supabase.co/auth/v1 PUBLIC_CLIENT_ID

The command writes public files. Never supply a secret. Rebuild each client and allow HTTPS connections to the issuer under its content security policy. Blank configuration leaves the profile link available. Drive uses its existing server callback /api/auth/f0undr and requires FOUNDR_ISSUER, FOUNDR_CLIENT_ID, DRIVE_FLOW_SECRET and NEXT_PUBLIC_APP_URL.

Test sign-in, consent denial, callback return, reload and tab sign-out. Check the grant in Accounts and revoke it there. Tab sign-out clears local identity only. Access tokens are visible to scripts on the app origin until expiry or removal. Review third-party scripts and database access policies before enabling. The browser display cannot authorize server data or admin operations.
