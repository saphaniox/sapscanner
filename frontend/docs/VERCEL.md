# Frontend on Vercel

Import the repository and set Root Directory to frontend. Use TanStack Start as the framework preset. Install command: npm ci. Build command: npm run build. Keep Output Directory at its framework default; do not override it with dist. Node: 22.x.

Add VITE_API_BASE_URL=https://YOUR_COOLIFY_API_DOMAIN to Production and Preview environment variables before building. This value is public and is embedded during the build. Do not put database credentials or AI keys on the frontend. Do not set BUILD_ANDROID=1 in Vercel. Nitro detects Vercel and produces its server and static asset output.

On the backend in Coolify, set FRONTEND_ORIGIN to the exact frontend domain plus https://localhost for Android. Include specific preview origins if testing Vercel previews; redeploy the backend after changes. Do not use a wildcard with sensitive APIs.

Deploy the backend first. Verify its /api/health endpoint over HTTPS, then deploy the frontend. Open /, /files and /tools directly; verify navigation and a document export, then test account login against the deployed backend. Scans are stored locally per browser origin: switching from localhost to a Vercel domain does not migrate scans automatically.

Changes to VITE_API_BASE_URL require a new frontend build. The Android APK must also be rebuilt with the deployed API URL.
