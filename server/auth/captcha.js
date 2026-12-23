const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// in production a missing secret blocks sign-ups instead of silently skipping the check
export async function verifyCaptcha(token, ip) {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) return process.env.NODE_ENV !== 'production' || process.env.ALLOW_NO_CAPTCHA === '1';
  if (!token) return false;
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip ?? '' }),
      signal: AbortSignal.timeout(5000)
    });
    const data = await res.json();
    return data.success === true;
  } catch {
    return false;
  }
}
