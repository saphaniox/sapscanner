# Project structure

The visible repository root contains backend/ and frontend/ only. Hidden .git and .gitignore preserve version control.

## Backend

backend/ contains the Express API, database, controllers, models, routes, tests, package manifest, lockfile and its own node_modules.

## Frontend

frontend/src/ contains the application code. frontend/public/ contains static assets. frontend/android/ contains the native Android project. frontend/docs/ contains documentation. frontend/scripts/ contains build helpers. Frontend dependencies live in frontend/node_modules.

## Commands

Run npm install in each application directory. Run npm run dev in each directory for development. Run npm run android:apk from frontend/ to build a debug APK. There is no root npm workspace.
