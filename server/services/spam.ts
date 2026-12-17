export async function verifySpamToken(params: {
  recaptchaToken?: string;
  challengeAnswer?: string;
  challengeExpected?: string;
  honeypot?: string;
}): Promise<{ ok: boolean; reason?: string }> {
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return { ok: false, reason: 'Automated submission detected.' };
  }

  const secret = process.env.RECAPTCHA_SECRET_KEY?.trim();
  if (secret && params.recaptchaToken) {
    try {
      const resp = await fetch('https://www.google.com/recaptcha/api/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          secret,
          response: params.recaptchaToken,
        }),
      });
      const data = (await resp.json()) as { success?: boolean; score?: number };
      if (!data.success || (typeof data.score === 'number' && data.score < 0.4)) {
        return { ok: false, reason: 'reCAPTCHA verification failed.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, reason: 'Unable to verify reCAPTCHA challenge.' };
    }
  }

  if (params.challengeExpected) {
    if (String(params.challengeAnswer || '').trim() !== String(params.challengeExpected).trim()) {
      return { ok: false, reason: 'Incorrect verification answer.' };
    }
  }

  return { ok: true };
}
