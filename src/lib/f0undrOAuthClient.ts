export interface F0undrOAuthConfig {
  issuerUrl: string;
  clientId: string;
  redirectUri: string;
  scopes?: string[];
}

export interface F0undrTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  id_token?: string;
  scope?: string;
}

export interface F0undrUserInfo {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('Web Crypto API requires HTTPS or localhost.');
  }
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const verifier = toBase64Url(randomBytes);
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier)
  );
  const challenge = toBase64Url(new Uint8Array(digest));
  return { verifier, challenge };
}

export async function startF0undrOAuthLogin(config: F0undrOAuthConfig): Promise<void> {
  const { verifier, challenge } = await createPkcePair();
  const stateBytes = new Uint8Array(16);
  crypto.getRandomValues(stateBytes);
  const state = toBase64Url(stateBytes);

  sessionStorage.setItem('f0undr_flow', JSON.stringify([config.issuerUrl, config.clientId, config.redirectUri, Date.now()]));
  sessionStorage.setItem('f0undr_pkce_verifier', verifier);
  sessionStorage.setItem('f0undr_oauth_state', state);

  const scopes = config.scopes?.join(' ') || 'openid profile email';
  const authorizeUrl = new URL(`${config.issuerUrl.replace(/\/$/, '')}/oauth/authorize`);
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('client_id', config.clientId);
  authorizeUrl.searchParams.set('redirect_uri', config.redirectUri);
  authorizeUrl.searchParams.set('scope', scopes);
  authorizeUrl.searchParams.set('state', state);
  authorizeUrl.searchParams.set('code_challenge', challenge);
  authorizeUrl.searchParams.set('code_challenge_method', 'S256');

  window.location.href = authorizeUrl.toString();
}

export async function exchangeF0undrOAuthCode(
  config: F0undrOAuthConfig,
  code: string,
  returnedState: string | null
): Promise<F0undrTokenResponse> {
  const expectedState = sessionStorage.getItem('f0undr_oauth_state');
  const verifier = sessionStorage.getItem('f0undr_pkce_verifier');

  if (!expectedState || returnedState !== expectedState) {
    throw new Error('OAuth state mismatch. Possible CSRF attempt.');
  }
  if (!verifier) {
    throw new Error('Missing PKCE code verifier in browser session.');
  }

  const [issuer, client, redirect, started] = JSON.parse(sessionStorage.getItem('f0undr_flow') || '[]');
  sessionStorage.removeItem('f0undr_flow');
  sessionStorage.removeItem('f0undr_oauth_state');
  sessionStorage.removeItem('f0undr_pkce_verifier');

  if (issuer !== config.issuerUrl || client !== config.clientId || redirect !== config.redirectUri ||
      !Number.isFinite(started) || Date.now() - started > 600000 || Date.now() < started || !code) {
    throw new Error('Invalid or expired login attempt.');
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    code,
    code_verifier: verifier,
  });

  const res = await fetch(`${config.issuerUrl.replace(/\/$/, '')}/oauth/token`, {
    redirect: 'error',
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error('Token exchange failed.');
  }

  return (await res.json()) as F0undrTokenResponse;
}

export async function fetchF0undrUserInfo(
  issuerUrl: string,
  accessToken: string
): Promise<F0undrUserInfo> {
  const res = await fetch(`${issuerUrl.replace(/\/$/, '')}/oauth/userinfo`, {
    redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw Object.assign(new Error('Failed to fetch f0undr UserInfo.'), { status: res.status });
  }

  return (await res.json()) as F0undrUserInfo;
}
