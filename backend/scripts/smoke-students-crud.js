/**
 * API smoke tests: authentication (login/refresh/logout), student CRUD, list filters, PDF proxy.
 * See docs/students-api-testing.md and docs/api-reference.md.
 *
 * Requires a running API. Resolves base URL from API_URL or PORT in backend/.env (default port 5003).
 */
/* eslint-disable no-console */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

function resolveApiOrigin() {
  if (process.env.API_URL) {
    return process.env.API_URL.replace(/\/$/, '');
  }
  const port = process.env.PORT || '5003';
  return `http://127.0.0.1:${port}`;
}

const API_ORIGIN = resolveApiOrigin();
const BASE = `${API_ORIGIN}/api/v1`;

function isConnectionRefused(err) {
  return err?.code === 'ECONNREFUSED' || err?.cause?.code === 'ECONNREFUSED';
}

/** Parses Set-Cookie lines from a login/refresh response into header-ready cookie values */
function parseSetCookieHeaders(res) {
  const list =
    typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const out = { accessToken: '', refreshToken: '', csrfToken: '' };
  for (const line of list) {
    const pair = line.split(';')[0];
    const i = pair.indexOf('=');
    if (i === -1) continue;
    const name = pair.slice(0, i).trim();
    const value = pair.slice(i + 1);
    if (name === 'accessToken' && value) out.accessToken = value;
    if (name === 'refreshToken' && value) out.refreshToken = value;
    if (name === 'csrfToken' && value) out.csrfToken = value;
  }
  return out;
}

function cookieHeader(tokens) {
  const parts = [];
  if (tokens.accessToken) parts.push(`accessToken=${tokens.accessToken}`);
  if (tokens.refreshToken) parts.push(`refreshToken=${tokens.refreshToken}`);
  if (tokens.csrfToken) parts.push(`csrfToken=${tokens.csrfToken}`);
  return parts.join('; ');
}

async function req(method, pathSuffix, { body, token, csrf, cookies } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (csrf) headers['X-CSRF-Token'] = csrf;
  if (cookies) headers.Cookie = cookies;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${pathSuffix}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { _raw: text };
  }
  return { status: res.status, json, text, headers: res.headers };
}

function assert(name, cond, detail) {
  if (!cond) {
    console.error(`FAIL: ${name}`, detail || '');
    process.exitCode = 1;
  } else {
    console.log(`ok: ${name}`);
  }
}

const createPayload = {
  name: 'Test Student API',
  gender: 'Male',
  phone: '1234567890',
  email: `student.smoke.${Date.now()}@example.com`,
  dob: '2010-01-15',
  currentAddress: 'Addr1',
  permanentAddress: 'Addr2',
  fatherName: 'F',
  guardianName: 'G',
  guardianPhone: '999',
  relationOfGuardian: 'Father',
  class: 'Grade 1',
  section: 'A',
  roll: '1',
  admissionDate: '2020-09-01',
  systemAccess: false
};

async function main() {
  console.log('BASE', BASE);

  const loginRes = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'admin@school-admin.com',
      password: '3OU4zn3q6Zh9'
    })
  });
  const tokens = parseSetCookieHeaders(loginRes);
  assert('login returns 200', loginRes.status === 200, loginRes.status);
  assert('Set-Cookie includes accessToken', Boolean(tokens.accessToken));
  assert('Set-Cookie includes refreshToken', Boolean(tokens.refreshToken));
  assert('Set-Cookie includes csrfToken', Boolean(tokens.csrfToken));

  if (!tokens.accessToken || !tokens.refreshToken || !tokens.csrfToken) {
    console.error('Abort: missing tokens after login.');
    process.exitCode = 1;
    return;
  }

  const { accessToken, refreshToken, csrfToken } = tokens;

  const refreshRes = await fetch(`${BASE}/auth/refresh`, {
    method: 'GET',
    headers: { Cookie: `refreshToken=${refreshToken}` }
  });
  assert('refresh returns 200', refreshRes.status === 200, refreshRes.status);
  const refreshCookies = parseSetCookieHeaders(refreshRes);
  const active = {
    accessToken: refreshCookies.accessToken || accessToken,
    refreshToken,
    csrfToken: refreshCookies.csrfToken || csrfToken
  };
  const activeCookies = cookieHeader(active);

  let list = await req('GET', '/students', {
    token: active.accessToken,
    csrf: active.csrfToken
  });
  assert('list students 200', list.status === 200, list.status);
  assert('list response has students array', Array.isArray(list.json?.students));

  const filtered = await req(
    'GET',
    `/students?class=${encodeURIComponent('Grade 1')}&section=${encodeURIComponent('A')}`,
    { token: active.accessToken, csrf: active.csrfToken }
  );
  assert('list with class/section filter 200', filtered.status === 200, filtered.status);

  let create = await req('POST', '/students', {
    token: active.accessToken,
    csrf: active.csrfToken,
    body: createPayload
  });
  assert('create 200', create.status === 200, `${create.status} ${create.text?.slice(0, 200)}`);

  const dup = await req('POST', '/students', {
    token: active.accessToken,
    csrf: active.csrfToken,
    body: createPayload
  });
  const dupErr = String(dup.json?.error || '');
  assert(
    'duplicate email fails with Email message',
    dup.status === 500 && dupErr.includes('Email'),
    `${dup.status} ${dup.text?.slice(0, 200)}`
  );

  const listAfter = await req('GET', '/students', {
    token: active.accessToken,
    csrf: active.csrfToken
  });
  const added = listAfter.json?.students?.find((s) => s.email === createPayload.email);
  const newId = added?.id;
  assert('created student appears in list', Boolean(newId), listAfter.text?.slice(0, 300));

  const report = await req('GET', `/students/${newId}/report`, {
    token: active.accessToken,
    csrf: active.csrfToken
  });
  const pdfConfigured = Boolean(process.env.PDF_REPORT_SERVICE_URL);
  if (pdfConfigured) {
    assert(
      'student report returns 200 or upstream error',
      report.status === 200 || report.status === 502 || report.status === 504,
      report.status
    );
  } else {
    assert('student report returns 503 when PDF service unset', report.status === 503, report.status);
  }

  let one = await req('GET', `/students/${newId}`, {
    token: active.accessToken,
    csrf: active.csrfToken
  });
  assert('read one 200', one.status === 200, one.status);
  assert('read one email matches', one.json?.email === createPayload.email);

  const updateBody = {
    ...createPayload,
    name: 'Test Student API Updated',
    systemAccess: true
  };
  let put = await req('PUT', `/students/${newId}`, {
    token: active.accessToken,
    csrf: active.csrfToken,
    body: updateBody
  });
  assert('update 200', put.status === 200, put.text?.slice(0, 200));

  let st = await req('POST', `/students/${newId}/status`, {
    token: active.accessToken,
    csrf: active.csrfToken,
    body: { status: false }
  });
  assert('status 200', st.status === 200, st.text?.slice(0, 200));

  let del = await req('DELETE', `/students/${newId}`, {
    token: active.accessToken,
    csrf: active.csrfToken
  });
  assert('delete 200', del.status === 200, del.text?.slice(0, 200));

  const gone = await req('GET', `/students/${newId}`, {
    token: active.accessToken,
    csrf: active.csrfToken
  });
  assert('after delete returns 404', gone.status === 404, gone.status);

  const badVal = await req('POST', '/students', {
    token: active.accessToken,
    csrf: active.csrfToken,
    body: { ...createPayload, email: 'not-an-email' }
  });
  assert('invalid email validation 400', badVal.status === 400, badVal.status);

  const noAuth = await req('GET', '/students');
  assert('no Authorization returns 401', noAuth.status === 401, noAuth.status);

  const badCsrf = await req('GET', '/students', {
    token: active.accessToken,
    csrf: '00000000-0000-0000-0000-000000000000'
  });
  assert('wrong CSRF returns 403', badCsrf.status === 403, badCsrf.status);

  const logoutRes = await fetch(`${BASE}/auth/logout`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${active.accessToken}`,
      'X-CSRF-Token': active.csrfToken,
      Cookie: activeCookies
    }
  });
  assert('logout returns 204', logoutRes.status === 204, logoutRes.status);

  if (process.exitCode === 1) {
    console.error('\nSome smoke tests failed.');
  } else {
    console.log('\nAll smoke tests passed.');
  }
}

main().catch((err) => {
  if (isConnectionRefused(err)) {
    console.error(
      `Cannot connect to ${API_ORIGIN} (connection refused).\n` +
        `Start the API first, then rerun:\n` +
        `  npm start\n` +
        `If the server uses another host/port, set API_URL, for example:\n` +
        `  API_URL=http://127.0.0.1:5003 npm run test:students-smoke`
    );
    process.exit(1);
    return;
  }
  console.error(err);
  process.exit(1);
});
