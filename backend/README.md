# SapScanner Backend

Node.js and Express API.

## MVC Folders

- `models`: API data and service objects.
- `views`: JSON response formatting.
- `controllers`: request handlers.
- `routes`: endpoint wiring.

## Commands

```sh
npm run dev
npm run test
npm run db:migrate
```

## Coolify / VPS Deployment

Use a PostgreSQL service in Coolify and set these environment variables on the
backend app:

```sh
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME
AUTH_SECRET=change-this-to-a-long-random-secret
FRONTEND_ORIGIN=https://sapscanner.vercel.app
STORAGE_DIR=/app/storage
JSON_LIMIT=25mb
MAX_UPLOAD_BYTES=26214400
DATABASE_AUTO_MIGRATE=true
```

Recommended Coolify volumes:

- `/app/storage` for uploaded files/PDFs/images.
- PostgreSQL volume managed by the Coolify PostgreSQL service.

Run migrations once after deploy:

```sh
npm --prefix backend run db:migrate
```

If `DATABASE_URL` is not set, the backend falls back to local development files
under `backend/data` and `backend/storage`.

## Endpoints

- `GET /api/health`
- `GET /api/app`
- `GET /api/auth/config`
- `POST /api/auth/signup/email`
- `POST /api/auth/signup/phone`
- `POST /api/auth/login`
- `POST /api/auth/google`
- `GET /api/auth/me`
- `GET /api/storage/files`
- `POST /api/storage/files`
- `GET /api/storage/files/:id/content`

See [Coolify deployment](COOLIFY.md) for Nixpacks/Railpack build settings, PostgreSQL, persistent storage, HTTPS and Android configuration.
