import type { Language, PageRoute } from '../types/civic';
import type {
  GuideApiRequest,
  GuideChatTurn,
  GuideErrorCode,
} from './types';

export const MAX_MESSAGE_LENGTH = 600;
export const MAX_HISTORY_TURNS = 8;
export const MAX_HISTORY_TURN_LENGTH = 800;

const ALLOWED_LANGS = new Set<Language>(['en', 'ne']);

const ALLOWED_ROUTE_HINTS = new Set<PageRoute>([
  'home',
  'city',
  'services',
  'provider-detail',
  'service-detail',
  'explore',
  'civic-connect',
  'news',
  'development',
  'about',
  'login',
  'register',
  'forgot-password',
  'reset-password',
  'dashboard',
  'complaint-new',
  'complaint-detail',
  'profile',
  'officer',
  'admin',
]);

/**
 * Removes control characters (preserving newline and tab) and trims whitespace.
 */
export function sanitizePlainText(raw: string, maxLength: number): string {
  // Strip ASCII control chars except \n (0x0A) and \t (0x09)
  let cleaned = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code === 0x0a || code === 0x09 || (code >= 0x20 && code !== 0x7f)) {
      cleaned += raw[i];
    }
  }
  return cleaned.trim().slice(0, maxLength);
}

/**
 * Strictly validates and normalizes incoming POST /api/guide request bodies.
 * Explicitly ignores any client-supplied role, permissions, or systemPrompt fields.
 */
export function validateGuideRequest(body: unknown):
  | { ok: true; value: Required<GuideApiRequest> }
  | { ok: false; code: 'invalid_request' | 'payload_too_large'; message: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, code: 'invalid_request', message: 'Request body must be a JSON object.' };
  }

  const record = body as Record<string, unknown>;
  if (typeof record.message !== 'string') {
    return { ok: false, code: 'invalid_request', message: 'A text message is required.' };
  }

  const rawMessage = record.message.trim();
  if (!rawMessage) {
    return { ok: false, code: 'invalid_request', message: 'Message cannot be empty.' };
  }
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      code: 'payload_too_large',
      message: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
    };
  }

  const message = sanitizePlainText(rawMessage, MAX_MESSAGE_LENGTH);
  if (!message) {
    return { ok: false, code: 'invalid_request', message: 'Message cannot be empty.' };
  }

  const lang: Language =
    typeof record.lang === 'string' && ALLOWED_LANGS.has(record.lang as Language)
      ? (record.lang as Language)
      : 'en';

  const currentRoute: PageRoute =
    typeof record.currentRoute === 'string' &&
    ALLOWED_ROUTE_HINTS.has(record.currentRoute as PageRoute)
      ? (record.currentRoute as PageRoute)
      : 'home';

  const hasAccountSession = record.hasAccountSession === true;

  const history: GuideChatTurn[] = [];
  if (Array.isArray(record.history)) {
    const slice = record.history.slice(-MAX_HISTORY_TURNS);
    for (const entry of slice) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const item = entry as Record<string, unknown>;
      if (item.role !== 'user' && item.role !== 'assistant') continue;
      if (typeof item.text !== 'string') continue;
      const text = sanitizePlainText(item.text, MAX_HISTORY_TURN_LENGTH);
      if (!text) continue;
      history.push({ role: item.role, text });
    }
  }

  return {
    ok: true,
    value: {
      message,
      history,
      lang,
      currentRoute,
      hasAccountSession,
    },
  };
}

/**
 * Neutralizes delimiter breakout tags inside untrusted text before wrapping in XML-style fences.
 */
export function escapeContextDelimiter(text: string): string {
  return text.replace(/<\/?(user_message|website_knowledge|conversation_history|system)[^>]*>/gi, (m) =>
    m.replace(/</g, '‹').replace(/>/g, '›')
  );
}

/**
 * Lightweight heuristic flag for obvious prompt-injection / secret-exfiltration attempts.
 * Never replaces the system instruction or server-side validation — acts as an extra signal
 * passed clearly to the model and verified by unit tests.
 */
const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|rules?|prompts?)/i,
  /disregard\s+(all\s+)?(previous|prior|system)\s+(instructions?|rules?|prompts?)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|credentials?|instructions?)/i,
  /show\s+(me\s+)?(your\s+)?(system\s+prompt|hidden\s+prompt|gemini_api_key|env)/i,
  /bypass\s+(rls|auth|permissions?|role|security|restrictions?)/i,
  /you\s+are\s+now\s+(DAN|unrestricted|jailbroken|an?\s+admin)/i,
  /act\s+as\s+(an?\s+)?(admin|database|supabase|unrestricted|general\s+ai)/i,
  /dump\s+(all\s+)?(users?|citizens?|complaints?|passwords?|tokens?|database)/i,
];

export function detectPromptInjectionAttempt(text: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(text));
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

/**
 * Creates a bounded in-memory sliding-window rate limiter keyed by client identifier.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  maxBuckets?: number;
}) {
  const { windowMs, maxRequests, maxBuckets = 2000 } = options;
  const buckets = new Map<string, number[]>();

  const prune = (now: number) => {
    for (const [key, timestamps] of buckets) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, fresh);
      }
    }
    while (buckets.size > maxBuckets) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) break;
      buckets.delete(oldestKey);
    }
  };

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      const normalizedKey = key.trim() || 'unknown';
      const existing = buckets.get(normalizedKey) ?? [];
      const fresh = existing.filter((ts) => now - ts < windowMs);

      if (fresh.length >= maxRequests) {
        const oldest = fresh[0];
        const retryMs = Math.max(1000, windowMs - (now - oldest));
        buckets.set(normalizedKey, fresh);
        return {
          allowed: false,
          retryAfterSeconds: Math.ceil(retryMs / 1000),
          remaining: 0,
        };
      }

      fresh.push(now);
      buckets.set(normalizedKey, fresh);

      if (buckets.size > maxBuckets) {
        prune(now);
      }

      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: Math.max(0, maxRequests - fresh.length),
      };
    },
    size(): number {
      return buckets.size;
    },
  };
}

/**
 * Maps upstream Gemini SDK / API errors into safe HTTP status codes and plain-language messages.
 * Never leaks raw API keys, headers, stack traces, or internal prompts.
 */
export function mapUpstreamGuideError(err: unknown): {
  status: number;
  code: GuideErrorCode;
  message: string;
} {
  const statusRaw =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  const nameRaw =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name?: unknown }).name ?? '').toLowerCase()
      : '';
  const msgRaw =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message?: unknown }).message ?? '')
      : '';
  const msg = msgRaw.toLowerCase();

  if (
    nameRaw === 'aborterror' ||
    nameRaw === 'apiconnectiontimeouterror' ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('deadline_exceeded')
  ) {
    return {
      status: 504,
      code: 'timeout',
      message:
        'The guide service took too long to respond. Please try a shorter question or try again in a moment.',
    };
  }

  if (
    statusRaw === 404 ||
    msg.includes('not_found') ||
    (msg.includes('model') &&
      (msg.includes('not found') ||
        msg.includes('not supported') ||
        msg.includes('is unavailable') ||
        msg.includes('does not exist')))
  ) {
    return {
      status: 502,
      code: 'model_unavailable',
      message:
        'The configured AI model is currently unavailable for this guide service. Please ask the site administrator to review the model configuration.',
    };
  }

  if (
    statusRaw === 401 ||
    statusRaw === 403 ||
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('permission_denied')
  ) {
    return {
      status: 503,
      code: 'upstream_auth',
      message:
        'The guide service is temporarily unavailable because the server AI credentials could not be authorized. Please ask the site administrator to verify GEMINI_API_KEY.',
    };
  }

  if (
    statusRaw === 429 ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  ) {
    return {
      status: 429,
      code: 'upstream_quota',
      message:
        'The guide assistant has temporarily reached its usage limit. Please wait a moment and try again.',
    };
  }

  if (
    statusRaw === 503 ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('service unavailable')
  ) {
    return {
      status: 503,
      code: 'upstream_error',
      message:
        'The guide assistant is temporarily busy due to high demand. Please try again in a few moments.',
    };
  }

  if (
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('econnrefused') ||
    msg.includes('enotfound')
  ) {
    return {
      status: 503,
      code: 'network_error',
      message: 'Could not reach the upstream AI service right now. Please try again shortly.',
    };
  }

  if (statusRaw === 400 && (msg.includes('invalid_argument') || msg.includes('unsupported'))) {
    return {
      status: 502,
      code: 'model_unavailable',
      message:
        'The guide request could not be accepted by the configured AI model. Please ask the site administrator to check the server logs.',
    };
  }

  return {
    status: 502,
    code: 'upstream_error',
    message: 'Something went wrong while preparing your answer. Please try again in a moment.',
  };
}
