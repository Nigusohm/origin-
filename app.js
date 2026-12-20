'use strict';

process.env.NODE_ENV = 'production';

// Explicitly bind our own HTTP server when running under cPanel Phusion Passenger.
const passenger = typeof PhusionPassenger !== 'undefined';
if (passenger) {
  PhusionPassenger.configure({ autoInstall: false });
}

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');

// Load .env.local and .env without overriding variables already set in cPanel UI.
try {
  const dotenv = require('dotenv');
  for (const filename of ['.env.local', '.env.production', '.env']) {
    const envPath = path.join(__dirname, filename);
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false, quiet: true });
    }
  }
} catch {
  // dotenv is optional if all env vars are supplied by cPanel Node.js Selector.
}

const DIST_DIR = path.resolve(__dirname, 'dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');
const MAX_PROXY_BODY_BYTES = 25 * 1024 * 1024; // 25 MB limit for image/receipt uploads
const PROXY_TIMEOUT_MS = 60_000; // Allow up to 60s for Render cold starts

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const COMPRESSIBLE_EXTS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.svg',
  '.txt',
  '.xml',
  '.webmanifest',
]);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const FORWARD_REQUEST_HEADERS = [
  'accept',
  'content-type',
  'authorization',
  'x-admin-session-token',
  'cookie',
  'stripe-signature',
  'chapa-signature',
  'x-chapa-signature',
  'user-agent',
];

const HOP_BY_HOP_HEADERS = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-encoding',
  'content-length',
];

// Lightweight in-memory cache for static asset buffers + precompressed variants.
// Keeps shared cPanel CPU and disk I/O near zero for repeat visitors.
const assetCache = new Map();

function applySecurityHeaders(res) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
}

function getCachedAsset(filePath) {
  const stat = fs.statSync(filePath);
  const existing = assetCache.get(filePath);
  if (existing && existing.mtimeMs === stat.mtimeMs && existing.size === stat.size) {
    return existing;
  }

  const raw = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const etag = `"${crypto.createHash('sha1').update(raw).digest('base64url')}"`;
  const entry = {
    raw,
    br: null,
    gzip: null,
    ext,
    contentType: MIME_TYPES[ext] || 'application/octet-stream',
    etag,
    mtimeMs: stat.mtimeMs,
    size: stat.size,
  };

  if (COMPRESSIBLE_EXTS.has(ext) && raw.length >= 256) {
    entry.gzip = zlib.gzipSync(raw, { level: zlib.constants.Z_BEST_SPEED });
    if (typeof zlib.brotliCompressSync === 'function') {
      entry.br = zlib.brotliCompressSync(raw, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
      });
    }
  }

  // Cap cache entries to avoid unbounded memory usage.
  if (assetCache.size > 200) {
    const oldestKey = assetCache.keys().next().value;
    if (oldestKey) assetCache.delete(oldestKey);
  }
  assetCache.set(filePath, entry);
  return entry;
}

function serveStaticFile(req, res, filePath, cacheControl) {
  const asset = getCachedAsset(filePath);
  applySecurityHeaders(res);
  res.setHeader('Content-Type', asset.contentType);
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('ETag', asset.etag);

  if (req.headers['if-none-match'] === asset.etag) {
    res.writeHead(304);
    res.end();
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  let body = asset.raw;

  if (asset.br || asset.gzip) {
    res.setHeader('Vary', 'Accept-Encoding');
    if (asset.br && acceptEncoding.includes('br')) {
      res.setHeader('Content-Encoding', 'br');
      body = asset.br;
    } else if (asset.gzip && acceptEncoding.includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      body = asset.gzip;
    }
  }

  res.setHeader('Content-Length', body.length);
  res.writeHead(200);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(body);
}

function readRequestBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        req.destroy();
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  applySecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': body.length,
  });
  res.end(body);
}

async function handleApiProxy(req, res, requestUrl) {
  const backendUrl = process.env.BACKEND_URL && process.env.BACKEND_URL.trim();
  if (!backendUrl) {
    console.error('[api-proxy] BACKEND_URL is not configured.');
    return sendJson(res, 503, {
      error: 'Backend service is not configured. Set BACKEND_URL in the cPanel environment.',
    });
  }

  const target = `${backendUrl.replace(/\/+$/, '')}${requestUrl.pathname}${requestUrl.search}`;
  const headers = new Headers();

  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = req.headers[name];
    if (typeof value === 'string' && value.length > 0) {
      headers.set(name, value);
    } else if (Array.isArray(value) && value.length > 0) {
      headers.set(name, value.join(', '));
    }
  }

  const forwardedFor = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  if (forwardedFor) {
    headers.set('x-forwarded-for', String(forwardedFor));
  }
  const forwardedProto = req.headers['x-forwarded-proto'] || 'https';
  headers.set('x-forwarded-proto', String(forwardedProto));

  const isGetOrHead = req.method === 'GET' || req.method === 'HEAD';
  let body;
  try {
    if (!isGetOrHead) {
      const buf = await readRequestBody(req, MAX_PROXY_BODY_BYTES);
      body = buf.length > 0 ? buf : undefined;
    }
  } catch (err) {
    if (err && err.statusCode === 413) {
      return sendJson(res, 413, { error: 'Uploaded payload exceeds the 25MB limit.' });
    }
    console.error('[api-proxy] Failed reading request body:', err);
    return sendJson(res, 400, { error: 'Invalid request body.' });
  }

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    });

    const responseHeaders = new Headers(upstream.headers);
    const connectionTokens = (responseHeaders.get('connection') || '').split(',');
    for (const name of [...connectionTokens, ...HOP_BY_HOP_HEADERS]) {
      const trimmed = name.trim();
      if (trimmed) responseHeaders.delete(trimmed);
    }

    const cookies = typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : [];
    responseHeaders.delete('set-cookie');

    applySecurityHeaders(res);
    res.setHeader('Cache-Control', 'no-store');
    for (const [key, value] of responseHeaders.entries()) {
      res.setHeader(key, value);
    }
    if (cookies.length > 0) {
      res.setHeader('Set-Cookie', cookies);
    }

    const noBody = req.method === 'HEAD' || upstream.status === 204 || upstream.status === 205 || upstream.status === 304;
    res.writeHead(upstream.status);
    if (noBody || !upstream.body) {
      res.end();
      return;
    }

    Readable.fromWeb(upstream.body).pipe(res);
  } catch (err) {
    console.error(`[api-proxy] ${requestUrl.pathname}:`, err instanceof Error ? err.message : 'Request failed');
    if (!res.headersSent) {
      sendJson(res, 503, { error: 'Backend service unavailable. Please try again in a moment.' });
    } else {
      res.end();
    }
  }
}

function resolveSafeDistPath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (decoded.includes('\0')) return null;

  const candidate = path.resolve(DIST_DIR, `.${decoded}`);
  if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + path.sep)) {
    return null;
  }
  return candidate;
}

function start() {
  if (!fs.existsSync(INDEX_FILE)) {
    throw new Error(
      'Production build missing (dist/index.html not found). Run "npm ci --include=dev && npm run build" before starting app.js.'
    );
  }

  const port = Number(process.env.PORT || 3000);
  if (!passenger && (!Number.isInteger(port) || port < 1 || port > 65535)) {
    throw new Error('PORT must be a number between 1 and 65535.');
  }

  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || 'localhost';
      const requestUrl = new URL(req.url || '/', `http://${host}`);
      const pathname = requestUrl.pathname;

      // Fast local health endpoint for cPanel monitoring.
      if (pathname === '/__health' && (req.method === 'GET' || req.method === 'HEAD')) {
        return sendJson(res, 200, {
          status: 'ok',
          node: process.version,
          uptime: Math.floor(process.uptime()),
          backendConfigured: Boolean(process.env.BACKEND_URL && process.env.BACKEND_URL.trim()),
        });
      }

      // Proxy all /api/* requests to BACKEND_URL so same-origin HttpOnly cookies work seamlessly.
      if (pathname === '/api' || pathname.startsWith('/api/')) {
        await handleApiProxy(req, res, requestUrl);
        return;
      }

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        applySecurityHeaders(res);
        res.writeHead(405, { Allow: 'GET, HEAD' });
        res.end('Method Not Allowed');
        return;
      }

      const filePath = resolveSafeDistPath(pathname);
      if (!filePath) {
        applySecurityHeaders(res);
        res.writeHead(400);
        res.end('Bad Request');
        return;
      }

      // Never serve hidden dotfiles such as .htaccess via the Node server.
      if (path.basename(filePath).startsWith('.')) {
        applySecurityHeaders(res);
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const isHashedAsset = pathname.startsWith('/assets/');
        const isImageAsset = pathname.startsWith('/images/');
        const cacheControl = isHashedAsset
          ? 'public, max-age=31536000, immutable'
          : isImageAsset
            ? 'public, max-age=2592000, stale-while-revalidate=86400'
            : pathname.endsWith('.html')
              ? 'no-cache, no-store, must-revalidate'
              : 'public, max-age=86400';
        serveStaticFile(req, res, filePath, cacheControl);
        return;
      }

      // Missing static asset request (e.g. /assets/old-chunk.js) must return 404, not index.html.
      const ext = path.extname(pathname).toLowerCase();
      if (ext && ext !== '.html') {
        applySecurityHeaders(res);
        res.writeHead(404, { 'Cache-Control': 'no-store' });
        res.end('Not Found');
        return;
      }

      // SPA fallback for all client-side React Router routes.
      serveStaticFile(req, res, INDEX_FILE, 'no-cache, no-store, must-revalidate');
    } catch (error) {
      console.error('Request failed:', error);
      if (!res.headersSent) {
        applySecurityHeaders(res);
        res.writeHead(500);
      }
      res.end('Internal Server Error');
    }
  });

  server.on('error', (error) => {
    console.error('Server startup failed:', error);
    process.exit(1);
  });

  const target = passenger ? 'passenger' : port;
  server.listen(target, () => {
    console.log(`React SPA production server ready on ${target} (Node ${process.version})`);
  });

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

try {
  start();
} catch (error) {
  console.error('FATAL BOOT ERROR:', error);
  process.exit(1);
}
