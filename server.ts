import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { generateGuideAnswer } from './server/geminiGuide';
import { getLocalizedErrorMessage, parseStoredLanguage } from './src/guide/language';
import { createRateLimiter, validateGuideRequest } from './src/guide/security';
import type { GuideApiErrorResponse } from './src/guide/types';
import type { Language } from './src/types/civic';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;

const ipLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  maxBuckets: 2000,
});

function getClientKey(req: Request): string {
  const forwarded = req.ip;
  return typeof forwarded === 'string' && forwarded.trim()
    ? forwarded.trim()
    : (req.socket.remoteAddress ?? 'unknown');
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });

  // Strict JSON body cap for API routes
  app.use('/api', express.json({ limit: '24kb' }));

  // Handle malformed or oversized JSON bodies safely
  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object') {
      const status = 'status' in err ? Number((err as { status?: unknown }).status) : NaN;
      const type = 'type' in err ? String((err as { type?: unknown }).type ?? '') : '';
      if (type === 'entity.too.large' || status === 413) {
        const body: GuideApiErrorResponse = {
          code: 'payload_too_large',
          error: 'Your request is too large. Please send a shorter question.',
        };
        res.status(413).json(body);
        return;
      }
      if (type === 'entity.parse.failed' || status === 400) {
        const body: GuideApiErrorResponse = {
          code: 'invalid_request',
          error: 'Invalid JSON request payload.',
        };
        res.status(400).json(body);
        return;
      }
    }
    next(err);
  });

  // Hamro Butwal Guide API endpoint (uses ONLY server-side process.env.GEMINI_API_KEY)
  app.post('/api/guide', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const reqLang: Language =
      req.body && typeof req.body === 'object' && 'lang' in req.body
        ? parseStoredLanguage(String((req.body as { lang?: unknown }).lang ?? ''))
        : 'en';

    const rate = ipLimiter.check(getClientKey(req));
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      const body: GuideApiErrorResponse = {
        code: 'rate_limited',
        error: getLocalizedErrorMessage('rate_limited', reqLang, rate.retryAfterSeconds),
        retryAfterSeconds: rate.retryAfterSeconds,
      };
      res.status(429).json(body);
      return;
    }

    const validated = validateGuideRequest(req.body);
    if (!validated.ok) {
      const body: GuideApiErrorResponse = {
        code: validated.code,
        error:
          reqLang === 'ne'
            ? getLocalizedErrorMessage(validated.code, 'ne')
            : validated.message,
      };
      res.status(validated.code === 'payload_too_large' ? 413 : 400).json(body);
      return;
    }

    try {
      const result = await generateGuideAnswer(validated.value);
      if (!result.ok) {
        const body: GuideApiErrorResponse = {
          code: result.code,
          error: result.message,
        };
        res.status(result.status).json(body);
        return;
      }
      res.status(200).json(result.data);
    } catch (err) {
      console.error(
        JSON.stringify({
          scope: 'hamro-butwal-guide',
          ts: new Date().toISOString(),
          event: 'guide_express_exception',
          errorName: err instanceof Error ? err.name : 'Error',
          hasGeminiApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
        })
      );
      const body: GuideApiErrorResponse = {
        code: 'upstream_error',
        error: getLocalizedErrorMessage('upstream_error', validated.value.lang),
      };
      res.status(500).json(body);
    }
  });

  app.all('/api/guide', (_req: Request, res: Response) => {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    const body: GuideApiErrorResponse = {
      code: 'method_not_allowed',
      error: 'Method not allowed. Use POST /api/guide.',
    };
    res.status(405).json(body);
  });

  // Return 404 JSON for any unknown /api/* path
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    // Serve a zero-WebSocket /@vite/client shim because HMR is disabled in this
    // environment and Vite's default middlewareMode client tries to open a
    // WebSocket to port 24678, which is unreachable behind the preview proxy.
    const viteClientShim = `
const sheetsMap = new Map();

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const hashIdx = url.indexOf('#');
  const hash = hashIdx >= 0 ? url.slice(hashIdx) : '';
  const searchIdx = url.indexOf('?');
  const search = searchIdx >= 0 ? url.slice(searchIdx, hashIdx >= 0 ? hashIdx : undefined) : '';
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash}\`;
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export class ErrorOverlay {}
`;
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(viteClientShim);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Hamro Butwal server running on http://0.0.0.0:${port}`);
  });
}

void createApp();
