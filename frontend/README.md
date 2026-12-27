# SapScanner Frontend

React, TanStack Start, and Vite app.

## MVC Folders

- `src/models`: client-side data models and storage logic.
- `src/views`: screen and UI composition.
- `src/controllers`: scanner, PDF, OCR, library, and tool behavior.

## Commands

```sh
npm run dev
npm run build
npm run test
```


## AI and Android

AI requests use the Express backend /api/ai endpoint. Configure SAPSCANNER_AI_API_KEY, SAPSCANNER_AI_MODEL and optionally SAPSCANNER_AI_BASE_URL in backend/.env. Limits are per backend process: 10 requests per account and 100 total per hour. Shared deployments require a shared limiter. See docs/ANDROID.md for Android setup.

## Vercel

See [Vercel deployment](docs/VERCEL.md). Set the Vercel Root Directory to frontend.
