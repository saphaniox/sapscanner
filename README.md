# SapScanner

SapScanner is a professional document scanner and file utility built with React, TanStack Start, Vite, Node.js, and Express.

## Architecture

- Frontend app: `frontend`.
- Frontend MVC: `frontend/src/models`, `frontend/src/views`, and `frontend/src/controllers`.
- Backend API: `backend`.
- Backend MVC: `backend/models`, `backend/views`, `backend/controllers`, and `backend/routes`.

## Development

Install dependencies:

```sh
npm install
```

Run the frontend:

```sh
npm run dev:frontend
```

Run the backend:

```sh
npm run dev:backend
```

You can also work inside each app directly:

```sh
cd frontend
npm run dev
```

```sh
cd backend
npm run dev
```

## Testing

```sh
npm test
```

Frontend build only:

```sh
npm run test:frontend
```

Backend health check only:

```sh
npm run test:backend
```

## Backend API

- `GET /api/health`
- `GET /api/app`
