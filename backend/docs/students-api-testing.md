# Student API — manual and automated testing

Base URL: `http://localhost:<PORT>/api/v1` (see `PORT` in `backend/.env`).

**Protected requests:** `Authorization: Bearer <accessToken>` and `X-CSRF-Token` (HMAC must match the access token). You may also mirror auth cookies from login.

## Automated smoke

From `backend/`, with the API running:

```bash
npm run test:students-smoke
API_URL=http://127.0.0.1:<PORT> npm run test:students-smoke
```

Covers: `POST /auth/login`, `GET /auth/refresh` (refresh cookie), `GET /students`, filtered `GET /students?class=…&section=…`, student CRUD, `GET /students/:id/report` (expects **503** if `PDF_REPORT_SERVICE_URL` is unset), validation and auth failures, `POST /auth/logout`.

## Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{"username":"admin@school-admin.com","password":"<seed password>"}
```

Seed credentials: `seed_db/README.md`.

## Refresh

Requires the `refreshToken` cookie from login (no Bearer):

```http
GET /api/v1/auth/refresh
Cookie: refreshToken=<value>
```

## Logout

Requires Bearer access token, `X-CSRF-Token`, and cookies including `refreshToken`:

```http
POST /api/v1/auth/logout
Authorization: Bearer <accessToken>
X-CSRF-Token: <csrf>
Cookie: accessToken=...; refreshToken=...; csrfToken=...
```

## Students

Query params use standard `&` (e.g. `?class=Grade%201&section=A`). `class` must be the **class name**, not the numeric id.

### List

```bash
curl -s "http://localhost:<PORT>/api/v1/students?class=Grade%201&section=A" \
  -H "Authorization: Bearer <ACCESS>" \
  -H "X-CSRF-Token: <CSRF>"
```

### Create / read / update / status / delete

Use the same headers as list; `POST`/`PUT` send JSON bodies as in `modules/students/students-schema.js`. Example delete:

```bash
curl -s -X DELETE "http://localhost:<PORT>/api/v1/students/<ID>" \
  -H "Authorization: Bearer <ACCESS>" \
  -H "X-CSRF-Token: <CSRF>"
```

### PDF report

```bash
curl -s -o report.pdf "http://localhost:<PORT>/api/v1/students/<ID>/report" \
  -H "Authorization: Bearer <ACCESS>" \
  -H "X-CSRF-Token: <CSRF>"
```

Without `PDF_REPORT_SERVICE_URL`, expect **503** JSON, not a file.

## Validation errors (`400`)

```json
{ "error": "Validation error", "detail": [{ "path": "...", "message": "..." }] }
```

## See also

- [api-reference.md](./api-reference.md) — full v1 surface (auth, students, notices, PDF).
