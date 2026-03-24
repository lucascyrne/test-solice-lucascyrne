# Backend — School Management API

Node.js REST API (Express + PostgreSQL) with JWT auth, CSRF protection, and feature modules under `src/modules`.

## Quick start

**Prerequisites:** Node.js 16+, PostgreSQL 12+

```bash
npm install
cp .env.example .env
# edit .env

createdb school_mgmt
psql -d school_mgmt -f ../seed_db/tables.sql
psql -d school_mgmt -f ../seed_db/seed-db.sql

npm start
```

See `.env.example` for all variables (including optional `PDF_REPORT_SERVICE_URL` for the Java PDF service proxy).

## Documentation

| Doc | Purpose |
|-----|---------|
| [docs/api-reference.md](docs/api-reference.md) | Auth, students, notices, PDF report endpoints |
| [docs/students-api-testing.md](docs/students-api-testing.md) | Manual / smoke testing for students |

## Project layout

```
src/
├── config/           # env, db, cors
├── middlewares/
├── modules/          # auth, students, notices, leave, …
├── routes/           # v1 route mounting
├── shared/repository/
├── templates/        # email templates (JS)
├── utils/
├── app.js
└── server.js         # registers module-alias, starts HTTP
```

Imports use the `module-alias` prefix `@src/` (see `package.json` → `_moduleAliases`).

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run `node ./src/server.js` |
| `npm run format` | Prettier write on `src/**/*.js` |
| `npm run format:check` | Prettier check |
| `npm run test:students-smoke` | Smoke: auth (login/refresh/logout), student CRUD, filters, PDF proxy (API must run) |

## Frontend

See [../frontend/README.md](../frontend/README.md).
