import { env } from '../config/env';
import { TURNSTILE_TIMEOUT_MS } from './limits';
import { logger } from './logger';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface TurnstileVerifyParams {
  token: string;
  remoteIp?: string;
}

export type TurnstileVerifier = (params: TurnstileVerifyParams) => Promise<boolean>;

interface SiteVerifyResponse {
  success?: unknown;
  'error-codes'?: unknown;
}

export async function verifyTurnstileToken({
  token,
  remoteIp,
}: TurnstileVerifyParams): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    logger.warn('Turnstile verification rejected because TURNSTILE_SECRET_KEY is not configured');
    return false;
  }

  const payload = new URLSearchParams();
  payload.set('secret', secret);
  payload.set('response', token);
  if (remoteIp && remoteIp.trim().length > 0) {
    payload.set('remoteip', remoteIp.trim());
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: payload.toString(),
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });

    if (!response.ok) {
      logger.warn({ status: response.status }, 'Turnstile siteverify returned non-OK status');
      return false;
    }

    const data = (await response.json()) as SiteVerifyResponse;
    if (data.success === true) {
      return true;
    }

    const errorCodes = Array.isArray(data['error-codes'])
      ? data['error-codes'].filter((code): code is string => typeof code === 'string').slice(0, 5)
      : [];
    logger.warn({ errorCodes }, 'Turnstile token verification failed');
    return false;
  } catch (error) {
    logger.warn(
      {
        err:
          error instanceof Error
            ? { name: error.name, message: error.message }
            : { message: 'Unknown Turnstile error' },
      },
      'Turnstile siteverify request failed',
    );
    return false;
  }
}
