# API reference (v1)

Base: `<ORIGIN>/api/v1` (e.g. `http://localhost:5007`).

**Auth for protected routes:** `Authorization: Bearer <accessToken>` and `X-CSRF-Token` matching the CSRF bound to that access token (see login / refresh). Browser clients may also send auth cookies.

---

## Authentication

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/login` | User login. Body: `{ "username", "password" }` (`username` = account email). Sets cookies; JSON returns account summary. |
| POST | `/auth/logout` | User logout. Requires `authenticateToken` + CSRF + `refreshToken` cookie (logout invalidates the refresh session). |
| GET | `/auth/refresh` | New access + CSRF. Send `Cookie: refreshToken=<token>` only. |

Other auth routes: `modules/auth/auth-router.js` (verify email, password setup, resend, reset).

---

## Student management

| Method | Path | Description |
|--------|------|-------------|
| GET | `/students` | List students. Optional query: `name`, `class` (class **name**), `section`, `roll`. |
| GET | `/students/:id` | Student detail. |
| POST | `/students` | Create. Body per `StudentCreateSchema` in `modules/students/students-schema.js`. |
| PUT | `/students/:id` | Update (full body like create + `systemAccess`). |
| DELETE | `/students/:id` | Delete (transactional cleanup in `students-repository.js`). |
| POST | `/students/:id/status` | Body: `{ "status": boolean }`. |
| GET | `/students/:id/report` | PDF proxy (see below). |

---

## Notice management

Requires `checkApiAccess` (role `1` exempt). RBAC row for `DELETE /notices/:id` is in `seed_db/seed-db.sql`.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/notices` | List notices for the current user. |
| POST | `/notices` | Create. Body includes `title`, `description`, `status`, recipient fields. |
| GET | `/notices/:id` | Detail. |
| PUT | `/notices/:id` | Update. |
| DELETE | `/notices/:id` | Delete (also `checkNoticeDeletePermission`). |
| POST | `/notices/:id/status` | Workflow status change. |
| GET | `/notices/pending` | Pending review. |

Extra routes (recipients, etc.): `modules/notices/notices-router.js`.

---

## PDF report (Java)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/students/:id/report` | Proxies `GET {PDF_REPORT_SERVICE_URL}/students/:id/report`, streams PDF. Forwards `Authorization` when set. |

Env: `PDF_REPORT_SERVICE_URL` — no trailing slash (e.g. `http://pdf:8080/api/v1`). If unset: **503** JSON error.

---

## Testing

Automated smoke (`npm run test:students-smoke` from `backend/`): login, refresh, student list + filters + CRUD + PDF (503 if service unset), validation, logout. See [students-api-testing.md](./students-api-testing.md).
