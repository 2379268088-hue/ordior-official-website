import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { duplexPair } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { createApp } from '../src/app.mjs';
import { createRateLimiter, getClientIp } from '../src/security.mjs';

const token = 'ordior-test-admin-bearer-2026';
const admin = { Authorization: 'Bearer ' + token };
const sample = { inquiryType: 'student_join', name: '测试同学', contact: 'student@ordior.example', message: '希望了解本学期软件测试岗位的实训安排。' };
const types = ['government_enterprise', 'university_coop', 'student_join'];
const slugs = ['nihao-lian', 'smart-shuttle', 'air-dome-booking'];

async function fixture(t, options = {}) {
  const root = await fs.mkdtemp(fileURLToPath(new URL('./ordior-test-', import.meta.url)));
  const dataDir = path.join(root, 'data');
  const publicDir = path.join(root, 'public');
  const apps = [];
  t.after(async () => {
    try { for (const app of apps) await app.close(); }
    finally { await fs.rm(root, { recursive: true, force: true }); }
  });
  await fs.mkdir(publicDir);
  async function open(overrides = {}) {
    const app = await createApp({ dataDir, publicDir, adminToken: token, ...options, ...overrides });
    apps.push(app);
    return app;
  }
  return { app: await open(), open, root, dataDir, publicDir };
}

const get = (app, url, headers = {}) => app.dispatch({ url, headers });
const post = (app, body, headers = {}) => app.dispatch({
  method: 'POST', url: '/api/inquiries', body, headers: { 'Content-Type': 'application/json', ...headers },
});
function data(response, status = 200) {
  assert.equal(response.statusCode, status, response.text);
  assert.equal(response.headers['content-type'], 'application/json; charset=utf-8');
  assert.equal(response.json().ok, true);
  return response.json().data;
}
function failure(response, status, code) {
  assert.equal(response.statusCode, status, response.text);
  assert.equal(response.json().ok, false);
  assert.equal(response.json().error.code, code);
  return response.json().error;
}

function assertSecurityHeaders({ headers }, context) {
  assert.equal(headers['x-content-type-options'], 'nosniff', context);
  assert.equal(headers['x-frame-options'], 'DENY', context);
  assert.equal(headers['referrer-policy'], 'strict-origin-when-cross-origin', context);
  assert.equal(headers['permissions-policy'], 'camera=(), microphone=(), geolocation=()', context);
  assert.equal(headers['cross-origin-opener-policy'], 'same-origin', context);
  assert.equal(headers['cross-origin-resource-policy'], 'same-origin', context);
  const csp = headers['content-security-policy'];
  assert.match(csp, /style-src 'self'; font-src 'self';/, context);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|googleapis/, context);
  assert.match(csp, /script-src 'self';/, context);
  assert.match(csp, /frame-ancestors 'none'/, context);
}

test('health identifies the running service and supports HEAD', async t => {
  const { app } = await fixture(t);
  const res = await get(app, '/api/health');
  data(res);
  const h = res.json();
  assert.equal(h.status, 'healthy');
  assert.equal(h.service, 'ordior-official-site');
  assert.equal(h.version, '1.0.0');
  assert.equal(h.storageEngine, 'node:sqlite');
  assert.equal(new Date(h.timestamp).toISOString(), h.timestamp);
  assert.ok(h.uptimeSeconds >= 0);
  const head = await app.dispatch({ method: 'HEAD', url: '/api/health' });
  assert.equal(head.statusCode, 200);
  assert.equal(head.text, '');
  assert.ok(Number(head.headers['content-length']) > 0);
});

test('overview has the specified institutional identity, pillars and security headers', async t => {
  const { app } = await fixture(t, { production: true });
  const res = await get(app, '/api/overview');
  const overview = data(res);
  assert.equal(overview.companyNameZh, '海南临绪元畴智能科技有限公司');
  assert.equal(overview.brandNameEn, 'ORDIOR');
  assert.equal(overview.brandShortZh, '临绪元畴');
  assert.equal(overview.dualMode, '场景落地 + 人才实训');
  assert.equal(overview.strategicPartner, '海南黎安数字科技发展有限公司 · 鸿蒙双创工坊');
  assert.deepEqual(overview.stats.map(s => s.value), ['20–30', '985·211', '397', '3']);
  assert.deepEqual(overview.pillars.map(p => p.indexCode), ['01', '02', '03']);
  assertSecurityHeaders(res);
  assert.equal(res.headers['strict-transport-security'], undefined);
  const secure = await get(app, '/api/overview', { 'X-Forwarded-Proto': 'HTTPS, http' });
  assert.equal(secure.headers['strict-transport-security'], 'max-age=31536000');
});

test('HEAD returns GET metadata without a body on every read route', async t => {
  const { app } = await fixture(t);
  for (const url of ['/api/overview', '/api/projects', '/api/projects/nihao-lian', '/api/workshop',
    '/api/survey-insights', '/api/inquiries/summary', '/api/admin/inquiries']) {
    const headers = url === '/api/admin/inquiries' ? admin : {};
    const res = await app.dispatch({ method: 'HEAD', url, headers });
    assert.equal(res.statusCode, 200, url);
    assert.equal(res.rawBody.length, 0, url);
    const full = await get(app, url, headers);
    assert.equal(Number(res.headers['content-length']), full.rawBody.length, url);
  }
  const denied = await app.dispatch({ method: 'HEAD', url: '/api/admin/inquiries' });
  assert.equal(denied.statusCode, 401);
  assert.equal(denied.rawBody.length, 0);
});

test('project list, category filtering, decoded slugs and sandbox evidence', async t => {
  const { app } = await fixture(t);
  const projects = data(await get(app, '/api/projects'));
  assert.deepEqual(projects.map(p => p.slug), slugs);
  for (const project of projects) {
    for (const key of ['indexCode', 'title', 'subtitle', 'category', 'categoryLabel', 'status', 'summary', 'evidenceScope',
      'metrics', 'architecture', 'highlights', 'trainingLinkage', 'demoState']) assert.ok(project[key], key);
    assert.equal(project.demoState.sandboxLabel, '方案架构交互沙盒 / 试运行验收演示（Architecture & Pilot Sandbox）');
    assert.deepEqual(data(await get(app, '/api/projects/' + project.slug)), project);
  }
  for (const category of ['all', 'ALL', '']) assert.deepEqual(data(await get(app, '/api/projects?category=' + category)), projects);
  for (const category of ['smart_mobility', 'SMART_MOBILITY']) {
    assert.deepEqual(data(await get(app, '/api/projects?category=' + category)), [projects[1]]);
  }
  assert.deepEqual(data(await get(app, '/api/projects?category=nonexistent')), []);
  assert.deepEqual(data(await get(app, '/api/projects/%73mart-shuttle')), projects[1]);
  failure(await get(app, '/api/projects/missing'), 404, 'NOT_FOUND');
  failure(await get(app, '/api/projects/%'), 400, 'BAD_REQUEST');
});

test('workshop staffing and stage counts match the training plan', async t => {
  const { app } = await fixture(t);
  const w = data(await get(app, '/api/workshop'));
  assert.equal(w.name, '鸿蒙双创工坊产教融合实训体系');
  assert.equal(w.partner, '海南黎安数字科技发展有限公司 · 鸿蒙双创工坊');
  assert.match(w.scale, /20–30/);
  assert.deepEqual(w.tracks.map(s => s.headcount), [8, 8, 4, 4]);
  assert.equal(w.coreTeamRoles.reduce((n, r) => n + r.headcount, 0), 8);
  assert.equal(w.workflowStages.length, 5);
  assert.equal(w.outcomes.length, 4);
});

test('survey percentages retain separate sample bases and question context', async t => {
  const { app } = await fixture(t);
  const s = data(await get(app, '/api/survey-insights'));
  assert.equal(s.sampleSize, 397);
  assert.equal(s.supplementaryVenueSurvey.sampleSize, 224);
  assert.ok(s.methodologyNote && s.sourceTitle);
  assert.deepEqual(s.keyFindings.map(f => f.denominator), [397, 397, 397, 397, 397, 397, 224, 224, 224, 224]);
  assert.deepEqual(s.supplementaryVenueSurvey.findingIds, s.keyFindings.filter(f => f.denominator === 224).map(f => f.id));
  for (const f of s.keyFindings) {
    assert.ok(f.questionType);
    assert.match(f.summary, /。$/);
    assert.match(f.systemAction, /。$/);
    assert.equal(f.percentage, Number((100 * f.count / f.denominator).toFixed(2)));
  }
  assert.equal(s.keyFindings.find(f => f.id === 'eta-top-demand').percentage, 41.06);
  assert.equal(s.keyFindings.find(f => f.id === 'venue-wasted-trips').percentage, 71.43);
  assert.equal(s.keyFindings.find(f => f.id === 'venue-slot-duration').percentage, 53.57);
  assert.equal(s.keyFindings.find(f => f.id === 'venue-advance-days').percentage, 46.43);
  assert.equal(s.keyFindings.find(f => f.id === 'arrival-uncertainty').questionType, '分项统计');
});

for (const forceJsonFallback of [false, true]) {
  const engine = forceJsonFallback ? 'json-atomic' : 'node:sqlite';
  test(engine + ' saves concurrent receipts, paginates, sanitizes and survives reopening', async t => {
    const { app, open, dataDir } = await fixture(t, { forceJsonFallback });
    assert.equal((await get(app, '/api/health')).json().storageEngine, engine);
    const responses = await Promise.all(Array.from({ length: 12 }, (_, i) => post(app, { ...sample, inquiryType: types[i % 3],
      name: '  测\u0001试  ', message: '首行\r\n这是第二行的测试文字。', email: '  ', projectScope: null, organization: ' 项目组 ' })));
    const receipts = responses.map(r => data(r, 201));
    assert.equal(new Set(receipts.map(r => r.id)).size, 12);
    assert.equal(new Set(receipts.map(r => r.referenceCode)).size, 12);
    for (const r of receipts) {
      assert.match(r.referenceCode, /^ORD-\d{8}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/);
      assert.equal(new Date(r.createdAt).toISOString(), r.createdAt);
      assert.deepEqual(Object.keys(r).sort(), ['id', 'referenceCode', 'inquiryType', 'createdAt', 'message'].sort());
    }
    if (forceJsonFallback) {
      assert.deepEqual(await fs.readdir(dataDir), ['inquiries.json']);
      const archive = JSON.parse(await fs.readFile(path.join(dataDir, 'inquiries.json'), 'utf8'));
      assert.equal(archive.version, 1);
      assert.equal(archive.inquiries.length, 12);
    }
    await app.close();
    const again = await open();
    const counts = data(await get(again, '/api/inquiries/summary'));
    assert.deepEqual(counts, { totalReceived: 12, responseSlaHours: 24, categories: { government_enterprise: 4, university_coop: 4, student_join: 4 } });
    const base = '/api/admin/inquiries';
    const { items, total } = data(await get(again, base, admin));
    assert.equal(total, 12);
    assert.deepEqual(new Set(items.map(r => r.id)), new Set(receipts.map(r => r.id)));
    assert.deepEqual(items.map(r => r.createdAt), items.map(r => r.createdAt).sort().reverse());
    for (const row of items) {
      assert.equal(row.name, '测试');
      assert.equal(row.message, '首行\n这是第二行的测试文字。');
      assert.equal(row.contact, sample.contact);
      assert.equal(row.organization, '项目组');
      assert.equal(row.email, null);
      assert.equal(row.projectScope, null);
    }
    const filtered = items.filter(r => r.inquiryType === 'student_join');
    assert.deepEqual(data(await get(again, base + '?limit=2&offset=1&inquiryType=student_join', admin)),
      { total: 4, items: filtered.slice(1, 3) });
    for (const query of ['limit=-1', 'limit=0', 'limit=201', 'offset=-1']) {
      failure(await get(again, base + '?' + query, admin), 400, 'VALIDATION_ERROR');
    }
    assert.equal(data(await get(again, base + '?limit=1&offset=0', admin)).items.length, 1);
    assert.equal(data(await get(again, base + '?limit=200', admin)).items.length, 12);
    const overview = await again.store.getOverview();
    overview.pillars.pop();
    assert.equal((await again.store.getOverview()).pillars.length, 3);
  });
}

test('SQLite restricts data files and removes retired seed projects on reopen', async t => {
  const { app, open, dataDir } = await fixture(t);
  const filename = path.join(dataDir, 'ordior.sqlite');
  assert.equal((await fs.stat(dataDir)).mode & 0o777, 0o700);
  for (const file of [filename, filename + '-wal', filename + '-shm']) {
    assert.equal((await fs.stat(file)).mode & 0o777, 0o600, file);
  }
  data(await post(app, sample), 201);
  await app.close();
  const db = new DatabaseSync(filename);
  try {
    db.prepare('INSERT INTO projects VALUES (?, ?, ?, ?)').run('retired', 'legacy', '00', '{}');
  } finally { db.close(); }
  const again = await open();
  failure(await get(again, '/api/projects/retired'), 404, 'NOT_FOUND');
  assert.deepEqual(data(await get(again, '/api/projects')).map(p => p.slug), slugs);
  assert.equal(data(await get(again, '/api/inquiries/summary')).totalReceived, 1);
});

test('explicit SQLite file path and automatic fallback with SQLite unavailable', async t => {
  const { root, open } = await fixture(t);
  const filename = path.join(root, 'custom.db');
  const app = await open({ dataDir: filename });
  assert.equal(app.store.storageEngine, 'node:sqlite');
  assert.ok((await fs.stat(filename)).size > 0);
  const url = new URL('../src/store.mjs', import.meta.url).href;
  const script = `import {createStore} from ${JSON.stringify(url)};
    const store = await createStore({dataDir:process.argv[1]});
    await store.createInquiry(${JSON.stringify(sample)}); console.log(store.storageEngine); await store.close();`;
  const result = execFileSync(process.execPath, ['--no-experimental-sqlite', '--input-type=module', '-e', script, filename], { encoding: 'utf8' });
  assert.equal(result.trim(), 'json-atomic');
  assert.equal(JSON.parse(await fs.readFile(path.join(root, 'inquiries.json'))).inquiries.length, 1);
});

test('required and optional field errors are collected together for missing, wrong and oversized values', async t => {
  const { app } = await fixture(t);
  const invalid = { inquiryType: 'other', name: 'a', message: 'short', contact: '1234', email: 'bad', organization: 17, projectScope: [] };
  const keys = Object.keys(invalid).sort();
  function invalidFields(res, expected) {
    assert.deepEqual(Object.keys(failure(res, 400, 'VALIDATION_ERROR').fields).sort(), expected);
  }
  invalidFields(await post(app, invalid), keys);
  invalidFields(await post(app, { inquiryType: null, name: 1, contact: {}, message: false }), ['contact', 'inquiryType', 'message', 'name']);
  invalidFields(await post(app, {}), ['contact', 'inquiryType', 'message', 'name']);
  invalidFields(await post(app, { name: 'x'.repeat(81), contact: 'x'.repeat(121), message: 'x'.repeat(2001),
    email: 'x'.repeat(150) + '@test.example', organization: 'x'.repeat(121), projectScope: 'x'.repeat(161) }), keys);
  data(await post(app, { ...sample, name: '人'.repeat(80), message: '文'.repeat(2000), contact: 'c'.repeat(120),
    email: 'x'.repeat(147) + '@test.example', organization: '🏫'.repeat(120), projectScope: 'a'.repeat(160) }), 201);
  data(await post(app, { ...sample, name: '二人', message: 'x'.repeat(10), contact: 'x'.repeat(5) }), 201);
});

test('inquiries require JSON media type before parsing the body', async t => {
  const { app } = await fixture(t);
  for (const headers of [{}, { 'Content-Type': 'text/plain' }]) {
    const res = await app.dispatch({ method: 'POST', url: '/api/inquiries', headers, body: '{' });
    failure(res, 415, 'UNSUPPORTED_MEDIA_TYPE');
    assert.equal(res.headers.connection, 'close');
  }
  data(await post(app, sample, { 'Content-Type': 'Application/JSON; charset=UTF-8' }), 201);
});

test('JSON reader handles invalid objects, empty input and a 65,536-byte boundary', async t => {
  const { app } = await fixture(t);
  for (const body of ['', '{', '   ']) failure(await post(app, body), 400, 'INVALID_JSON');
  for (const body of [null, [], '42', '"text"', false]) failure(await post(app, body), 400, 'VALIDATION_ERROR');
  const base = JSON.stringify(sample);
  const exact = base + ' '.repeat(65536 - Buffer.byteLength(base));
  data(await post(app, exact), 201);
  const oversized = await post(app, exact + ' ');
  failure(oversized, 413, 'PAYLOAD_TOO_LARGE');
  assert.equal(oversized.headers.connection, 'close');
  failure(await post(app, '{', { 'Content-Length': '65537' }), 413, 'PAYLOAD_TOO_LARGE');
});

test('honeypot runs before validation and only real submissions affect totals', async t => {
  const { app } = await fixture(t);
  for (const website of ['https://spam.example', true, 1, {}]) {
    assert.deepEqual(data(await post(app, { website }), 202), { ignored: true });
  }
  assert.equal(data(await get(app, '/api/inquiries/summary')).totalReceived, 0);
  assert.deepEqual(data(await get(app, '/api/admin/inquiries', admin)), { total: 0, items: [] });
  for (const website of ['   ', false, null]) data(await post(app, { ...sample, website }), 201);
});

test('admin gate protects records and configures challenges and caching', async t => {
  const { app, open } = await fixture(t);
  data(await post(app, sample), 201);
  const url = '/api/admin/inquiries';
  const disabled = await open({ adminToken: '   ' });
  failure(await get(disabled, url, admin), 503, 'ADMIN_AUTH_UNCONFIGURED');
  for (const headers of [{}, { Authorization: 'Basic demo' }, { Authorization: 'Bearer incorrect' }]) {
    const res = await get(app, url, headers);
    failure(res, 401, 'UNAUTHORIZED');
    assert.equal(res.headers['www-authenticate'], 'Bearer realm="ordior-admin"');
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.ok(!res.text.includes(sample.contact));
  }
  const res = await get(app, url, { Authorization: 'bearer  ' + token });
  assert.equal(data(res).items[0].contact, sample.contact);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('admin quota counts only failed credentials and is independent of submissions', async t => {
  const { app } = await fixture(t, { adminRateLimit: { maxRequests: 2 }, rateLimit: { maxRequests: 1 } });
  const url = '/api/admin/inquiries';
  failure(await get(app, url), 401, 'UNAUTHORIZED');
  for (let i = 0; i < 4; i++) data(await get(app, url, admin));
  const last = await get(app, url, { Authorization: 'Bearer invalid' });
  failure(last, 401, 'UNAUTHORIZED');
  assert.equal(last.headers['www-authenticate'], 'Bearer realm="ordior-admin"');
  const limited = await get(app, url);
  failure(limited, 429, 'RATE_LIMITED');
  assert.ok(Number(limited.headers['retry-after']) > 0);
  assert.equal(limited.headers.connection, 'close');
  data(await post(app, sample), 201);
});

test('rate limiting precedes JSON parsing and respects proxy trust and window expiry', async t => {
  const { app, open } = await fixture(t, { rateLimit: { maxRequests: 3, windowMs: 60000 }, trustProxy: false });
  for (let i = 0; i < 3; i++) failure(await post(app, '{'), 400, 'INVALID_JSON');
  const limited = await post(app, '{', { 'X-Forwarded-For': '192.0.2.1' });
  failure(limited, 429, 'RATE_LIMITED');
  assert.ok(Number(limited.headers['retry-after']) > 0);
  for (const hops of [1, 2]) {
    const trusted = await open({ rateLimit: { maxRequests: 1 }, trustProxy: hops });
    const forwarded = chain => ({ 'X-Forwarded-For': hops === 2 ? chain + ', 203.0.113.7' : chain });
    data(await post(trusted, sample, forwarded('198.51.100.1, 192.0.2.1')), 201);
    const same = await post(trusted, sample, forwarded('198.51.100.2, 192.0.2.1'));
    failure(same, 429, 'RATE_LIMITED');
    assert.equal(same.headers.connection, 'close');
    failure(await post(trusted, sample, forwarded('::ffff:192.0.2.1')), 429, 'RATE_LIMITED');
    data(await post(trusted, sample, forwarded('198.51.100.2, 192.0.2.2')), 201);
  }
  const req = { socket: { remoteAddress: '::ffff:127.0.0.1' }, headers: { 'x-forwarded-for': 'bad' } };
  assert.equal(getClientIp(req, { trustProxy: 1 }), '127.0.0.1');
  req.headers['x-forwarded-for'] = '192.0.2.1';
  assert.equal(getClientIp(req, { trustProxy: 2 }), '127.0.0.1');
  const check = createRateLimiter({ maxRequests: 2, windowMs: 1500 });
  assert.equal(check('client', 0).remaining, 1);
  assert.equal(check('client', 900).remaining, 0);
  assert.equal(check('client', 950).allowed, false);
  assert.equal(check('client', 1501).remaining, 0);
  assert.equal(check('client', 1550).allowed, false);
});

test('limiter evicts the least recently used key and probes do not consume a slot', () => {
  const check = createRateLimiter({ maxRequests: 1, maxKeys: 2 });
  const probe = key => check(key, 1, { record: false }).allowed;
  check('first', 0);
  check('second', 0);
  assert.equal(probe('first'), false);
  assert.equal(probe('unseen'), true);
  check('third', 1);
  assert.equal(probe('second'), true);
  assert.equal(probe('first'), false);
  assert.equal(probe('third'), false);
});

test('CORS preflight, unknown routes and method negotiation', async t => {
  const { app, open } = await fixture(t, { allowedOrigins: 'https://one.example, https://two.example' });
  const headers = { Origin: 'https://two.example' };
  const res = await app.dispatch({ method: 'OPTIONS', url: '/api/inquiries', headers });
  assert.equal(res.statusCode, 204);
  assert.equal(res.text, '');
  assert.equal(res.headers['access-control-allow-origin'], headers.Origin);
  assert.equal(res.headers['access-control-allow-headers'], 'Content-Type, Authorization');
  assert.equal(res.headers['access-control-max-age'], '86400');
  assert.equal(res.headers.vary, 'Origin');
  const other = await app.dispatch({ method: 'OPTIONS', url: '/api/inquiries', headers: { Origin: 'https://other.example' } });
  assert.equal(other.statusCode, 204);
  assert.equal(other.headers['access-control-allow-origin'], undefined);
  assert.match(other.headers.allow, /POST/);
  const wildcard = await open({ allowedOrigins: ['*'] });
  assert.equal((await get(wildcard, '/api/health', headers)).headers['access-control-allow-origin'], '*');
  for (const [url, method] of [['/api/inquiries', 'GET'], ['/api/projects/nihao-lian', 'DELETE'], ['/api/workshop', 'POST']]) {
    const wrong = await app.dispatch({ method, url });
    failure(wrong, 405, 'METHOD_NOT_ALLOWED');
    assert.ok(wrong.headers.allow);
  }
  for (const url of ['/api', '/api/unknown']) failure(await get(app, url, { Accept: 'text/html' }), 404, 'NOT_FOUND');
});

test('static MIME types, directory index and HTML-only SPA fallback', async t => {
  const { app, publicDir } = await fixture(t);
  failure(await get(app, '/workshop-detail'), 404, 'NOT_FOUND');
  await fs.writeFile(path.join(publicDir, 'index.html'), '<main>Home</main>');
  await fs.mkdir(path.join(publicDir, 'nested'));
  await fs.writeFile(path.join(publicDir, 'nested/index.html'), '<main>Nested</main>');
  const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json',
    map: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg',
    jpeg: 'image/jpeg', webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf',
    otf: 'font/otf', txt: 'text/plain', xml: 'application/xml', bin: 'application/octet-stream' };
  for (const [ext, mime] of Object.entries(types)) {
    await fs.writeFile(path.join(publicDir, 'asset.' + ext), 'example');
    const res = await get(app, '/asset.' + ext);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['content-type'].split(';')[0], mime);
    assert.equal(res.text, 'example');
  }
  const home = await get(app, '/');
  assert.equal(home.headers['cache-control'], 'public, max-age=0, must-revalidate');
  assert.equal(home.text, '<main>Home</main>');
  const campaign = await get(app, '/?utm=50%');
  assert.equal(campaign.statusCode, 200);
  assert.equal(campaign.text, home.text);
  assert.equal((await get(app, '/nested/')).text, '<main>Nested</main>');
  for (const headers of [{}, { Accept: 'text/html' }, { Accept: '*/*' }]) {
    assert.equal((await get(app, '/workshop-detail', headers)).text, home.text);
  }
  failure(await get(app, '/workshop-detail', { Accept: 'application/json' }), 404, 'NOT_FOUND');
  failure(await get(app, '/assets/missing.png', { Accept: 'text/html' }), 404, 'NOT_FOUND');
  failure(await get(app, '/api/unknown', { Accept: 'text/html' }), 404, 'NOT_FOUND');
  failure(await app.dispatch({ method: 'POST', url: '/asset.css' }), 405, 'METHOD_NOT_ALLOWED');
});

for (const method of ['GET', 'HEAD']) {
  test(`${method} serves the SPA index on dedicated page routes`, async t => {
    const { app, publicDir } = await fixture(t);
    const index = '<!doctype html><title>SPA entry</title>';
    await fs.writeFile(path.join(publicDir, 'index.html'), index);
    const pages = ['/dual-mode', '/systems', '/workshop', '/research', '/contact'];
    const urls = ['/', ...pages.flatMap(page => [page, page + '/']),
      '/contact?tab=student_join', '/contact/?tab=university_coop'];
    for (const headers of [{}, { Accept: 'text/html' }, { Accept: '*/*' }, { Accept: '' },
      { Accept: 'application/json, TEXT/HTML' }, { Accept: 'Application/XHTML+XML' }, { Accept: 'TEXT/*' }]) {
      for (const url of urls) {
        const context = `${method} ${url} Accept=${JSON.stringify(headers.Accept)}`;
        const res = await app.dispatch({ method, url, headers });
        assert.equal(res.statusCode, 200, context);
        assert.equal(res.headers['content-type'], 'text/html; charset=utf-8', context);
        assert.equal(Number(res.headers['content-length']), Buffer.byteLength(index), context);
        assert.equal(res.text, method === 'HEAD' ? '' : index, context);
        assertSecurityHeaders(res, context);
        if (url !== '/') assert.match(res.headers.vary, /(?:^|,\s*)Accept(?:,|$)/i, context);
      }
    }
  });

  test(`${method} keeps JSON-only SPA requests, unknown APIs and missing assets at 404`, async t => {
    const { app, publicDir } = await fixture(t);
    await fs.writeFile(path.join(publicDir, 'index.html'), '<main>SPA</main>');
    for (const [url, headers] of [
      ['/systems/', { Accept: 'application/json' }],
      ['/api/unknown', { Accept: 'text/html' }],
      ['/css/missing.css', { Accept: '*/*' }],
      ['/css/missing.css/', { Accept: '*/*' }],
    ]) {
      const res = await app.dispatch({ method, url, headers });
      assert.equal(res.statusCode, 404, url);
      assert.equal(res.headers['content-type'], 'application/json; charset=utf-8', url);
      if (method === 'HEAD') assert.equal(res.rawBody.length, 0, url);
      else failure(res, 404, 'NOT_FOUND');
    }
  });
}

test('static gzip, variant-specific ETags, conditional GET and HEAD', async t => {
  const { app, publicDir } = await fixture(t, { allowedOrigins: ['https://one.example'] });
  const css = 'main { color: black; }\n'.repeat(50);
  await fs.mkdir(path.join(publicDir, 'css'));
  await fs.writeFile(path.join(publicDir, 'css/main.css'), css);
  const url = '/css/main.css';
  const plain = await get(app, url);
  assert.equal(plain.text, css);
  assert.equal(Number(plain.headers['content-length']), Buffer.byteLength(css));
  const headers = { 'Accept-Encoding': 'br, gzip', Origin: 'https://one.example' };
  const gzip = await get(app, url, headers);
  assert.equal(gzip.headers['content-encoding'], 'gzip');
  assert.deepEqual(new Set(gzip.headers.vary.split(', ')), new Set(['Accept-Encoding', 'Origin']));
  assert.equal(gzip.headers['cache-control'], 'public, max-age=3600, stale-while-revalidate=86400');
  assert.equal(gunzipSync(gzip.rawBody).toString(), css);
  assert.notEqual(gzip.headers.etag, plain.headers.etag);
  const cached = await get(app, url, { ...headers, 'If-None-Match': gzip.headers.etag });
  assert.equal(cached.statusCode, 304);
  assert.equal(cached.rawBody.length, 0);
  assert.equal(cached.headers.etag, gzip.headers.etag);
  assert.equal(cached.headers['cache-control'], gzip.headers['cache-control']);
  assert.equal((await get(app, url, { 'If-None-Match': gzip.headers.etag })).statusCode, 200);
  assert.equal((await get(app, url, { 'Accept-Encoding': 'gzip;q=0' })).text, css);
  const head = await app.dispatch({ method: 'HEAD', url, headers });
  assert.equal(head.rawBody.length, 0);
  assert.deepEqual(head.headers, gzip.headers);
});

test('static handler rejects hidden paths, malformed encodings and symlinks leaving public', async t => {
  const { app, publicDir, root } = await fixture(t);
  await fs.writeFile(path.join(publicDir, 'index.html'), 'home');
  await fs.writeFile(path.join(publicDir, '.env'), 'test fixture');
  await fs.mkdir(path.join(root, 'private'));
  await fs.writeFile(path.join(root, 'private/index.html'), 'private fixture');
  await fs.symlink(path.join(root, 'private'), path.join(publicDir, 'outside'));
  await fs.symlink(path.join(root, 'private/index.html'), path.join(publicDir, 'linked.html'));
  await fs.symlink(path.join(publicDir, '.env'), path.join(publicDir, 'hidden.txt'));
  for (const url of ['/.env', '/assets/.secret', '/.git/config', '/../package.json', '/%2e%2e/package.json',
    '/a%5cb', '/outside', '/outside/index.html', '/linked.html', '/hidden.txt']) {
    failure(await get(app, url), 404, 'NOT_FOUND');
  }
  for (const url of ['/%', '/%00', '/?q=%00']) failure(await get(app, url), 400, 'BAD_REQUEST');
});

test('unexpected store failures return a generic response', async t => {
  const lines = [];
  const { app } = await fixture(t, { onError: line => lines.push(line) });
  app.store.getOverview = () => { throw new Error('private diagnostic'); };
  const res = await get(app, '/api/overview?contact=' + sample.contact, admin);
  assert.deepEqual(failure(res, 500, 'INTERNAL_ERROR'), { code: 'INTERNAL_ERROR', message: '服务器内部错误' });
  assert.equal(lines.length, 1);
  assert.ok(!lines[0].includes(sample.contact) && !lines[0].includes(token) && !lines[0].includes('\n'));
  const { timestamp, ...entry } = JSON.parse(lines[0]);
  assert.equal(new Date(timestamp).toISOString(), timestamp);
  assert.deepEqual(entry, { level: 'error', method: 'GET', pathname: '/api/overview', code: 'INTERNAL_ERROR', message: 'private diagnostic' });
});


test('JSON queue recovers after a failed write without losing accepted records', async t => {
  const lines = [];
  const { app, dataDir } = await fixture(t, { forceJsonFallback: true, onError: line => lines.push(line) });
  const archive = path.join(dataDir, 'inquiries.json');
  data(await post(app, sample), 201);
  const original = await fs.readFile(archive);
  await fs.writeFile(archive, 'invalid fixture');
  failure(await post(app, sample), 500, 'INTERNAL_ERROR');
  assert.equal(JSON.parse(lines[0]).message, 'Invalid inquiry archive');
  assert.equal(await fs.readFile(archive, 'utf8'), 'invalid fixture');
  await fs.writeFile(archive, original);
  data(await post(app, sample), 201);
  assert.equal(data(await get(app, '/api/inquiries/summary')).totalReceived, 2);
  assert.deepEqual(await fs.readdir(dataDir), ['inquiries.json']);
});

test('HTTP server and client exchange health, receipts and chunked size errors', async t => {
  const { app } = await fixture(t);
  const server = http.createServer(app.handler);
  let transport;
  try {
    await once(server.listen(0, '127.0.0.1'), 'listening');
    const port = server.address().port;
    const probe = net.connect(port, '127.0.0.1');
    try { await once(probe, 'connect'); }
    finally { probe.destroy(); }
    transport = { host: '127.0.0.1', port, agent: false };
    t.after(() => new Promise(resolve => server.close(resolve)));
  } catch (error) {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    if (error.code !== 'EPERM' && error.code !== 'EACCES') throw error;
    t.diagnostic(`TCP loopback ${error.syscall} denied (${error.code}). Exercising node:http over duplex streams.`);
    transport = { createConnection() {
      const [client, peer] = duplexPair();
      server.emit('connection', peer);
      t.after(() => { client.destroy(); peer.destroy(); });
      return client;
    } };
  }

  async function request(pathname, chunks = []) {
    const response = await new Promise((resolve, reject) => {
      const req = http.request({ ...transport, path: pathname, method: chunks.length ? 'POST' : 'GET',
        headers: { Connection: 'close', 'Content-Type': 'application/json' } }, resolve);
      req.on('error', reject);
      for (const chunk of chunks) req.write(chunk);
      req.end();
    });
    const body = [];
    for await (const chunk of response) body.push(chunk);
    return { status: response.statusCode, json: JSON.parse(Buffer.concat(body)) };
  }
  const health = await request('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.service, 'ordior-official-site');
  const saved = await request('/api/inquiries', [JSON.stringify(sample)]);
  assert.equal(saved.status, 201);
  assert.ok(saved.json.data.referenceCode);
  const oversized = await request('/api/inquiries', [' '.repeat(32768), ' '.repeat(32769)]);
  assert.equal(oversized.status, 413);
  assert.equal(oversized.json.error.code, 'PAYLOAD_TOO_LARGE');
});
