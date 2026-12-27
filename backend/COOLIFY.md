# Deploy to Coolify

1. Push this repository to your Git provider. In Coolify add a PostgreSQL database and start it. Keep it private and copy its internal connection URL.
2. Add a new application from the repository. Choose Nixpacks or Railpack as the build pack. Set Base Directory to `/backend`, install command to `npm ci --omit=dev`, build command empty, start command to `npm start`, and port to `4000`. The application directory must be backend/, not the repository root. Nixpacks reads backend/nixpacks.toml; Railpack detects Node from package.json and package-lock.json.
3. Set your API domain, for example `https://api.example.com`. Point its DNS record at the VPS. Coolify handles routing and HTTPS.
4. Add the environment variables below as runtime variables. Keep secrets out of Git and out of frontend VITE variables.
5. Add persistent storage mounted at `/app/storage`. Ensure the mount is writable by container UID/GID 1000. Use PostgreSQL for account and file metadata. Back up both the database and uploads.
6. Set the health check path to `/api/health`, port 4000, expected status 200. Deploy and inspect logs for `PostgreSQL database connected` and the API listening message.

## Build variables

For Nixpacks set NIXPACKS_NODE_VERSION=22. For Railpack set RAILPACK_NODE_VERSION=22. Keep the application type as a server application, not a static site.

## Required runtime variables

```dotenv
NODE_ENV=production
HOST=0.0.0.0
PORT=4000
DATABASE_URL=<Coolify PostgreSQL internal connection URL>
DATABASE_SSL=false
DATABASE_AUTO_MIGRATE=true
AUTH_SECRET=<generate a long random secret>
FRONTEND_ORIGIN=https://your-frontend-domain.example,https://localhost
STORAGE_DIR=/app/storage
JSON_LIMIT=36mb
MAX_UPLOAD_BYTES=26214400
```

Use DATABASE_SSL=false only for the private database connection inside the Coolify network. Configure database TLS if connecting externally. FRONTEND_ORIGIN is a comma-separated list of exact origins without trailing slashes; https://localhost permits the bundled Android WebView.

Optional: GOOGLE_CLIENT_ID, SAPSCANNER_AI_API_KEY, SAPSCANNER_AI_MODEL, SAPSCANNER_AI_BASE_URL. AI tools remain unavailable until the provider key and model are configured. AI limits are in memory per backend container; use one replica until a shared limiter is implemented.

The schema initializes on startup when DATABASE_AUTO_MIGRATE=true. Preserve the same AUTH_SECRET across deployments. Do not deploy with the example secret.

## Verify

Open https://YOUR_API_DOMAIN/api/health and /api/auth/config. Test signup, login and a small upload. A healthy response alone does not prove the database or upload volume works.

Set VITE_API_BASE_URL=https://YOUR_API_DOMAIN in the frontend build environment and rebuild the web app and APK. An existing APK using localhost will not automatically pick up this change.

Coolify supplies environment variables directly. For local development, npm start and npm run dev load backend/.env when it exists. Keep .env, node_modules, data and storage out of Git; configure production variables in Coolify.

## Office conversion service

Add a private Gotenberg service in Coolify (official image gotenberg/gotenberg:8). Do not expose it publicly. Set GOTENBERG_URL on the backend to its internal http://service-name:3000 URL. Use one backend replica initially; conversion concurrency limits are per process. This service is an additional managed container, not a change to your backend Nixpacks/Railpack build.

Authenticated POST /api/conversion/word-to-pdf accepts a DOCX as dataBase64 and returns a PDF as dataBase64. It limits input to 15 MB, output to 25 MB, two simultaneous conversions and a 90-second deadline. The reverse proxy must allow at least 100 seconds and the configured JSON body size. Scanned documents may contain sensitive data; keep Gotenberg on the private service network. Exact rendering depends on available fonts. Test representative documents before release.

PDF-to-Word remains text extraction rather than layout reconstruction. Full PDF-to-Word fidelity, OCR accuracy and editor interactions are not certified by this change.
