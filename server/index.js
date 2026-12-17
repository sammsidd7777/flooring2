import { createServer } from 'node:http';
import { readFile, readFileSync, stat } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { productsData } from '../src/data/productData.js';
import { buildSitemap, getRobotsText, isKnownPublicRoute, renderSeoHead, resolveCmsRedirect } from './seo.js';

const PROJECT_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST_ROOT = resolve(PROJECT_ROOT, 'dist');
const MAX_BODY_BYTES = 64 * 1024;
const MAX_HISTORY_MESSAGES = 16;
const MAX_MESSAGE_LENGTH = 2_000;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1_000;
const RATE_LIMIT_REQUESTS = 15;
const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function loadEnvFile(filePath) {
  let contents;
  try {
    contents = readFileSync(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }

  for (const line of contents.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    const value = match[2].replace(/^(['"])(.*)\1$/, '$2');
    process.env[match[1]] = value;
  }
}

loadEnvFile(resolve(PROJECT_ROOT, '.env.local'));
loadEnvFile(resolve(PROJECT_ROOT, '.env'));

function safeCatalog() {
  return productsData
    .filter((product) => product.category === 'Carpet')
    .map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      features: Array.isArray(product.features) ? product.features : [],
      listedPrice: product.priceRange || null,
    }));
}

const catalog = safeCatalog();
const catalogById = new Map(catalog.map((product) => [product.id, product]));

export function buildSystemPrompt(contextualProductId) {
  const contextualProduct = catalogById.get(contextualProductId);
  return [
    'You are Krishna Carpet Assistant, a courteous carpet consultant for Krishna Enterprises.',
    'Understand informal English, Hindi, Hinglish, and common spelling mistakes. Reply in the language and tone the customer is using.',
    'Use prior conversation messages as memory. Do not ask again for room type, colour, budget, or measurements the customer already supplied.',
    'Use only the catalogue facts below for product names, materials, dimensions, features, and listed prices. A listed price is not a stock or availability guarantee.',
    'Never invent a price, specification, stock level, delivery time, warranty, company policy, or service promise. If the catalogue does not say, be honest and offer human assistance.',
    'You may give clearly framed general interior-design suggestions, but do not present them as official product facts.',
    'Be concise, natural, and helpful. Do not repeat the welcome greeting in every turn. Handle greetings, thanks, and unrelated questions politely.',
    'The website area calculator supports multiple rooms, feet or metres, totals in square feet and square metres, and 0%, 5%, 10%, or 15% wastage. The room visualizer makes a local manually adjusted preview; it does not generate an AI-edited image.',
    'Return exactly one JSON object with this shape: {"reply":"your answer","productIds":[1,2]}. Do not use markdown or add other keys.',
    'Use productIds only for catalogue items relevant to the answer, at most three IDs. Every ID must exist in the catalogue. Use an empty array when no product cards would help.',
    `Current carpet catalogue (source: website productData.js): ${JSON.stringify(catalog)}`,
    contextualProduct
      ? `The customer is currently viewing this catalogue product: ${JSON.stringify(contextualProduct)}`
      : 'The customer is not currently viewing a specific carpet.',
  ].join('\n\n');
}

function jsonResponse(response, status, body, extraHeaders = {}) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  response.end(JSON.stringify(body));
}

function isAllowedOrigin(request, env) {
  const origin = request.headers.origin;
  if (!origin) return true;

  const allowList = (env.ALLOWED_ORIGINS
    || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (allowList.includes(origin)) return true;

  try {
    return new URL(origin).host === request.headers.host;
  } catch {
    return false;
  }
}

function originHeaders(request, env) {
  const origin = request.headers.origin;
  return origin && isAllowedOrigin(request, env)
    ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
    : {};
}

function rateLimit(request, rateLimits, now, limit) {
  if (rateLimits.size > 2_000) {
    for (const [address, entry] of rateLimits) {
      if (now - entry.windowStartedAt >= RATE_LIMIT_WINDOW_MS) rateLimits.delete(address);
    }
  }

  const address = request.socket.remoteAddress || 'unknown';
  const current = rateLimits.get(address);
  if (!current || now - current.windowStartedAt >= RATE_LIMIT_WINDOW_MS) {
    rateLimits.set(address, { windowStartedAt: now, count: 1 });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error('Request body is too large.');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.statusCode = 400;
    throw error;
  }
}

function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_HISTORY_MESSAGES) {
    return 'Send between 1 and 16 conversation messages.';
  }

  for (const message of messages) {
    if (
      !message
      || !['user', 'assistant'].includes(message.role)
      || typeof message.content !== 'string'
      || message.content.trim().length === 0
      || message.content.length > MAX_MESSAGE_LENGTH
    ) {
      return 'Each message must have a valid role and contain 1–2000 characters.';
    }
  }

  if (messages.at(-1).role !== 'user') return 'The latest conversation message must be from the customer.';
  return undefined;
}

function extractModelResponse(content) {
  const text = typeof content === 'string'
    ? content.trim()
    : Array.isArray(content)
      ? content.map((part) => typeof part?.text === 'string' ? part.text : '').join('').trim()
      : '';
  if (!text) return undefined;

  const withoutFence = text.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
  try {
    const parsed = JSON.parse(withoutFence);
    if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) return undefined;
    const productIds = Array.isArray(parsed.productIds)
      ? [...new Set(parsed.productIds.filter((id) => catalogById.has(id)))].slice(0, 3)
      : [];
    return { reply: parsed.reply.trim().slice(0, 4_000), productIds };
  } catch {
    return { reply: text.slice(0, 4_000), productIds: [] };
  }
}

function getProviderConfig(env) {
  return {
    apiKey: env.AI_API_KEY?.trim(),
    baseUrl: (env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    model: env.AI_MODEL?.trim() || 'gpt-4o-mini',
  };
}

function createChatHandler({ env, fetchImpl, rateLimits, now, rateLimitRequests }) {
  return async (request, response) => {
    const cors = originHeaders(request, env);
    if (!isAllowedOrigin(request, env)) {
      jsonResponse(response, 403, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed.' } });
      return;
    }

    if (!rateLimit(request, rateLimits, now(), rateLimitRequests)) {
      jsonResponse(response, 429, { error: { code: 'RATE_LIMITED', message: 'Please wait a moment before trying again.' } }, cors);
      return;
    }

    const { apiKey, baseUrl, model } = getProviderConfig(env);
    if (!apiKey) {
      jsonResponse(response, 503, {
        error: {
          code: 'AI_NOT_CONFIGURED',
          message: 'The AI service is not configured. Please contact Krishna Enterprises directly for assistance.',
        },
      }, cors);
      return;
    }

    if (!request.headers['content-type']?.toLowerCase().startsWith('application/json')) {
      jsonResponse(response, 415, {
        error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Send the conversation as JSON.' },
      }, cors);
      return;
    }

    let payload;
    try {
      payload = await readJsonBody(request);
    } catch (error) {
      jsonResponse(response, error.statusCode || 400, {
        error: { code: 'INVALID_REQUEST', message: error.message },
      }, cors);
      return;
    }

    const messageError = validateMessages(payload.messages);
    if (messageError) {
      jsonResponse(response, 400, { error: { code: 'INVALID_MESSAGES', message: messageError } }, cors);
      return;
    }

    const contextualProductId = Number.isInteger(payload.contextualProductId)
      ? payload.contextualProductId
      : undefined;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25_000);

    try {
      const providerResponse = await fetchImpl(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: buildSystemPrompt(contextualProductId) },
            ...payload.messages,
          ],
          temperature: 0.4,
          max_tokens: 500,
        }),
        signal: controller.signal,
      });

      if (!providerResponse.ok) {
        jsonResponse(response, 502, {
          error: {
            code: providerResponse.status === 429 ? 'AI_PROVIDER_BUSY' : 'AI_PROVIDER_ERROR',
            message: providerResponse.status === 429
              ? 'The AI service is busy right now. Please try again shortly.'
              : 'The AI service could not answer right now. Please try again or contact the team.',
          },
        }, cors);
        return;
      }

      const result = await providerResponse.json();
      const assistantMessage = extractModelResponse(result.choices?.[0]?.message?.content);
      if (!assistantMessage) {
        jsonResponse(response, 502, {
          error: {
            code: 'AI_INVALID_RESPONSE',
            message: 'The AI service returned an unreadable response. Please try again or contact the team.',
          },
        }, cors);
        return;
      }

      jsonResponse(response, 200, assistantMessage, cors);
    } catch (error) {
      const timedOut = error.name === 'AbortError';
      jsonResponse(response, timedOut ? 504 : 502, {
        error: {
          code: timedOut ? 'AI_TIMEOUT' : 'AI_UNAVAILABLE',
          message: timedOut
            ? 'The AI response took too long. Please try again or contact the team.'
            : 'The AI service is temporarily unavailable. Please try again or contact the team.',
        },
      }, cors);
    } finally {
      clearTimeout(timeout);
    }
  };
}

function serveStaticFile(request, response, pathname, env, routeStatus = 200) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    response.writeHead(400).end('Invalid URL.');
    return;
  }

  const requestedFile = resolve(DIST_ROOT, `.${decodedPath}`);
  if (requestedFile !== DIST_ROOT && !requestedFile.startsWith(`${DIST_ROOT}${sep}`)) {
    response.writeHead(403).end('Forbidden.');
    return;
  }

  const isAssetPath = decodedPath.startsWith('/assets/') || extname(decodedPath) !== '';
  const candidate = isAssetPath ? requestedFile : resolve(DIST_ROOT, 'index.html');
  stat(candidate, (statError, fileStat) => {
    if (statError || !fileStat.isFile()) {
      response.writeHead(isAssetPath ? 404 : 503).end(isAssetPath ? 'Not found.' : 'Build the frontend before starting the production server.');
      return;
    }
    const isAdminPath = decodedPath === '/admin' || decodedPath.startsWith('/admin/');
    response.writeHead(routeStatus, {
      'Cache-Control': candidate.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Type': MIME_TYPES[extname(candidate).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      ...(isAdminPath ? { 'X-Robots-Tag': 'noindex, nofollow' } : {}),
    });
    if (request.method === 'HEAD') {
      response.end();
    } else {
      readFile(candidate, (readError, contents) => {
        if (readError) {
          response.destroy(readError);
          return;
        }
        if (candidate === resolve(DIST_ROOT, 'index.html')) {
          const forwardedProtocol = request.headers['x-forwarded-proto']?.split(',')[0]?.trim();
          const protocol = forwardedProtocol === 'https' ? 'https' : 'http';
          const origin = `${protocol}://${request.headers.host || 'localhost'}`;
          void renderSeoHead(decodedPath, origin, env, fetch, routeStatus).then((seoHead) => {
            const html = contents.toString('utf8')
              .replace(/<title>[\s\S]*?<\/title>/i, '')
              .replace(/<meta\s+name=["']description["'][^>]*>/i, '')
              .replace(/<meta\s+name=["']robots["'][^>]*>/i, '')
              .replace(/<link\s+rel=["']canonical["'][^>]*>/i, '')
              .replace('</head>', `${seoHead}</head>`);
            response.setHeader('Content-Length', Buffer.byteLength(html));
            response.end(html);
          }).catch((seoError) => {
            console.error('Server-rendered SEO metadata failed:', seoError);
            response.setHeader('Content-Length', contents.length);
            response.end(contents);
          });
          return;
        }
        response.setHeader('Content-Length', contents.length);
        response.end(contents);
      });
    }
  });
}

export function createAssistantServer({
  env = process.env,
  fetchImpl = fetch,
  now = Date.now,
  rateLimitRequests = RATE_LIMIT_REQUESTS,
  serveStatic = true,
} = {}) {
  const rateLimits = new Map();
  const handleChat = createChatHandler({ env, fetchImpl, rateLimits, now, rateLimitRequests });

  return createServer(async (request, response) => {
    const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

    if (request.method === 'OPTIONS' && requestUrl.pathname === '/api/assistant/chat') {
      if (!isAllowedOrigin(request, env)) {
        jsonResponse(response, 403, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'This origin is not allowed.' } });
        return;
      }
      response.writeHead(204, {
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        ...originHeaders(request, env),
      });
      response.end();
      return;
    }

    if (request.method === 'GET' && requestUrl.pathname === '/api/assistant/status') {
      jsonResponse(response, 200, { configured: Boolean(getProviderConfig(env).apiKey) }, originHeaders(request, env));
      return;
    }

    if (request.method === 'POST' && requestUrl.pathname === '/api/assistant/chat') {
      await handleChat(request, response);
      return;
    }

    if (requestUrl.pathname.startsWith('/api/')) {
      jsonResponse(response, 404, { error: { code: 'NOT_FOUND', message: 'API route not found.' } });
      return;
    }

    if (request.method === 'GET' && requestUrl.pathname === '/robots.txt') {
      const protocol = request.headers['x-forwarded-proto']?.split(',')[0]?.trim() === 'https' ? 'https' : 'http';
      const origin = `${protocol}://${request.headers.host || 'localhost'}`;
      const body = getRobotsText(origin);
      response.writeHead(200, {
        'Cache-Control': 'public, max-age=300',
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'Content-Length': Buffer.byteLength(body),
      });
      response.end(body);
      return;
    }

    if (request.method === 'GET' && requestUrl.pathname === '/sitemap.xml') {
      try {
        const protocol = request.headers['x-forwarded-proto']?.split(',')[0]?.trim() === 'https' ? 'https' : 'http';
        const origin = `${protocol}://${request.headers.host || 'localhost'}`;
        const body = await buildSitemap(env, origin);
        response.writeHead(200, {
          'Cache-Control': 'public, max-age=300',
          'Content-Type': 'application/xml; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
          'Content-Length': Buffer.byteLength(body),
        });
        response.end(body);
      } catch (sitemapError) {
        console.error('The dynamic sitemap could not be generated:', sitemapError);
        jsonResponse(response, 503, { error: { code: 'SITEMAP_UNAVAILABLE', message: 'The sitemap is temporarily unavailable.' } });
      }
      return;
    }

    if (!serveStatic || !['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(404).end('Not found.');
      return;
    }

    try {
      const redirect = await resolveCmsRedirect(requestUrl.pathname, env);
      if (redirect) {
        response.writeHead(redirect.status, { Location: redirect.location, 'Cache-Control': redirect.status === 301 ? 'public, max-age=3600' : 'no-store' }).end();
        return;
      }
    } catch (redirectError) {
      console.error('CMS redirect lookup failed:', redirectError);
    }

    const isFileRequest = Boolean(extname(requestUrl.pathname)) || requestUrl.pathname.startsWith('/assets/');
    const isRouteKnown = isFileRequest || await isKnownPublicRoute(requestUrl.pathname, env).catch((routeError) => {
      console.error('The requested route could not be validated:', routeError);
      return true;
    });
    serveStaticFile(request, response, requestUrl.pathname, env, isRouteKnown ? 200 : 404);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createAssistantServer();
  const port = Number(process.env.PORT || process.env.ASSISTANT_API_PORT) || 8787;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Krishna Enterprises server listening on port ${port}`);
  });
}
