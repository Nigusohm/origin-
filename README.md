# Origin & Everlasting Trading PLC — Web Frontend

React 19 + Vite + React Router SPA with a lightweight Node.js production server (`app.js`) optimized for **cPanel** (Phusion Passenger) deployment and optional static Apache hosting (`public/.htaccess`).

## Local Development

**Requirements:** Node.js `>= 22.0.0`

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set `BACKEND_URL` to your running backend origin (defaults to `http://127.0.0.1:4000` in dev).
3. Start the Vite dev server (proxies `/api/*` to `BACKEND_URL`):
   ```bash
   npm run dev
   ```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server with HMR and `/api` proxy |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run build` | Build optimized production bundle into `dist/` |
| `npm run preview` | Preview `dist/` locally via Vite |
| `npm start` | Run the cPanel production server (`node app.js`) |

## cPanel Deployment

### Option 1: Node.js Selector + Phusion Passenger (Recommended)
1. In **cPanel → Setup Node.js App**, select **Node 22**, set **Application startup file** to `app.js`, and set `BACKEND_URL` to your deployed backend origin (no trailing `/api`). Do **not** set `PORT`.
2. Deploy via Git using `.cpanel.yml`, or run inside the application root:
   ```bash
   npm ci --include=dev --no-audit --no-fund
   npm run build
   mkdir -p tmp && touch tmp/restart.txt
   ```
3. Verify:
   - `https://yourdomain.com/__health` → `{ "status": "ok", "backendConfigured": true, ... }`
   - `https://yourdomain.com/api/health` → proxied response from your backend

`app.js` serves `dist/` with in-memory Brotli/Gzip precompression, `ETag`/`304`, immutable caching for hashed `/assets/*`, SPA route fallbacks, security headers, and reverse-proxies all `/api/*` requests to `BACKEND_URL` so same-origin `HttpOnly` cookies work seamlessly.

### Option 2: Pure Static Hosting (`public_html`)
Upload the contents of `dist/` (including the bundled `.htaccess`) to `public_html`. If your backend runs on a different origin, set `VITE_API_BASE_URL` before running `npm run build` and configure CORS on your backend.
