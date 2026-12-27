import type { IncomingMessage, ServerResponse } from 'node:http';
import { generateGuideAnswer } from './geminiGuide';
import { getLocalizedErrorMessage, parseStoredLanguage } from '../src/guide/language';
import { createRateLimiter, validateGuideRequest } from '../src/guide/security';
import type { GuideApiErrorResponse } from '../src/guide/types';
import type { Language } from '../src/types/civic';

const MAX_BODY_BYTES = 24 * 1024;

const ipLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  maxBuckets: 2000,
});

interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: unknown,
  extraHeaders?: Record<string, string>
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      res.setHeader(key, value);
    }
  }
  res.end(JSON.stringify(payload));
}

function getClientKey(req: ServerlessRequest): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff[0]?.trim()) {
    return xff[0].split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress ?? 'unknown';
}

async function readJsonBody(
  req: ServerlessRequest
): Promise<{ ok: true; value: unknown } | { ok: false; status: number; body: GuideApiErrorResponse }> {
  // Vercel Node.js Functions may pre-parse JSON bodies into req.body
  if (req.body !== undefined) {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      const approxBytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
      if (approxBytes > MAX_BODY_BYTES) {
        return {
          ok: false,
          status: 413,
          body: {
            code: 'payload_too_large',
            error: 'Your request is too large. Please send a shorter question.',
          },
        };
      }
      return { ok: true, value: req.body };
    }
    if (typeof req.body === 'string' || Buffer.isBuffer(req.body)) {
      const byteLength = Buffer.byteLength(req.body);
      if (byteLength > MAX_BODY_BYTES) {
        return {
          ok: false,
          status: 413,
          body: {
            code: 'payload_too_large',
            error: 'Your request is too large. Please send a shorter question.',
          },
        };
      }
      try {
        return { ok: true, value: JSON.parse(req.body.toString('utf8')) };
      } catch {
        return {
          ok: false,
          status: 400,
          body: {
            code: 'invalid_request',
            error: 'Invalid JSON request payload.',
          },
        };
      }
    }
  }

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (
      result: { ok: true; value: unknown } | { ok: false; status: number; body: GuideApiErrorResponse }
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        finish({
          ok: false,
          status: 413,
          body: {
            code: 'payload_too_large',
            error: 'Your request is too large. Please send a shorter question.',
          },
        });
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        finish({
          ok: false,
          status: 400,
          body: {
            code: 'invalid_request',
            error: 'Request body must be a JSON object.',
          },
        });
        return;
      }
      try {
        finish({ ok: true, value: JSON.parse(raw) });
      } catch {
        finish({
          ok: false,
          status: 400,
          body: {
            code: 'invalid_request',
            error: 'Invalid JSON request payload.',
          },
        });
      }
    });

    req.on('error', () => {
      finish({
        ok: false,
        status: 400,
        body: {
          code: 'invalid_request',
          error: 'Could not read the request body.',
        },
      });
    });
  });
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerResponse
): Promise<void> {
  const method = (req.method ?? 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }

  if (method !== 'POST') {
    const body: GuideApiErrorResponse = {
      code: 'method_not_allowed',
      error: 'Method not allowed. Use POST /api/guide.',
    };
    sendJson(res, 405, body, { Allow: 'POST, OPTIONS' });
    return;
  }

  const rate = ipLimiter.check(getClientKey(req));
  if (!rate.allowed) {
    const body: GuideApiErrorResponse = {
      code: 'rate_limited',
      error: `Too many questions sent in a short time. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
      retryAfterSeconds: rate.retryAfterSeconds,
    };
    sendJson(res, 429, body, { 'Retry-After': String(rate.retryAfterSeconds) });
    return;
  }

  const parsedBody = await readJsonBody(req);
  if (!parsedBody.ok) {
    sendJson(res, parsedBody.status, parsedBody.body);
    return;
  }

  const reqLang: Language =
    parsedBody.value && typeof parsedBody.value === 'object' && 'lang' in parsedBody.value
      ? parseStoredLanguage(String((parsedBody.value as { lang?: unknown }).lang ?? ''))
      : 'en';

  const validated = validateGuideRequest(parsedBody.value);
  if (!validated.ok) {
    const body: GuideApiErrorResponse = {
      code: validated.code,
      error:
        reqLang === 'ne'
          ? getLocalizedErrorMessage(validated.code, 'ne')
          : validated.message,
    };
    sendJson(res, validated.code === 'payload_too_large' ? 413 : 400, body);
    return;
  }

  try {
    const result = await generateGuideAnswer(validated.value);
    if (!result.ok) {
      const body: GuideApiErrorResponse = {
        code: result.code,
        error: result.message,
      };
      sendJson(res, result.status, body);
      return;
    }
    sendJson(res, 200, result.data);
  } catch (err) {
    console.error(
      JSON.stringify({
        scope: 'hamro-butwal-guide',
        ts: new Date().toISOString(),
        event: 'guide_handler_exception',
        errorName: err instanceof Error ? err.name : 'Error',
        hasGeminiApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      })
    );
    const body: GuideApiErrorResponse = {
      code: 'upstream_error',
      error: getLocalizedErrorMessage('upstream_error', validated.value.lang),
    };
    sendJson(res, 500, body);
  }
}
