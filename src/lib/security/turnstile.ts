/**
 * Server-side Cloudflare Turnstile human-verification helper.
 * Strictly validates tokens against Cloudflare's siteverify endpoint when
 * TURNSTILE_SECRET_KEY is configured in environment variables.
 */
export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

export async function verifyTurnstileToken(params: {
  token: string | null | undefined;
  remoteIp?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    // Allow gracefully when Turnstile keys are not yet provisioned
    return { ok: true };
  }

  const token = (params.token || "").trim();
  if (!token) {
    return { ok: false, error: "Please complete the human verification check." };
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token);
    if (params.remoteIp) form.set("remoteip", params.remoteIp);

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      }
    );

    if (!res.ok) {
      return { ok: false, error: "Verification service unavailable. Please try again." };
    }
    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: "Human verification failed. Please retry." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not verify human check. Please try again." };
  }
}
