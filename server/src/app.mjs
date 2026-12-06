import { Readable, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { createStore, inquiryTypes } from './store.mjs';
import { createStaticHandler } from './static.mjs';
import { apiError, applySecurityHeaders, handleCors, getClientIp, createRateLimiter,
  readJsonBody, validateAndSanitizeInquiry, verifyAdminAuth } from './security.mjs';

function send(req, res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', body.length);
  res.end(req.method === 'HEAD' ? undefined : body);
}

function pageNumber(params, key, fallback, max = Number.MAX_SAFE_INTEGER) {
  const raw = params.get(key);
  if (raw === null) return fallback;
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value > max || (key === 'limit' && value < 1)) {
    throw apiError(400, 'VALIDATION_ERROR', key === 'limit' ? 'limit 须为 1 至 200 的整数' : 'offset 须为非负整数');
  }
  return value;
}

const readMethods = ['GET', 'HEAD'];
const routeMethods = new Map([
  ['/api/health', readMethods], ['/api/overview', readMethods], ['/api/projects', readMethods],
  ['/api/projects/:slug', readMethods], ['/api/workshop', readMethods], ['/api/survey-insights', readMethods],
  ['/api/inquiries', ['POST']], ['/api/inquiries/summary', readMethods], ['/api/admin/inquiries', readMethods],
]);

export async function createApp(options = {}) {
  const store = await createStore(options);
  const serve = createStaticHandler(options);
  const checkRate = createRateLimiter(options.rateLimit);
  const checkAdminRate = createRateLimiter(options.adminRateLimit ?? options.rateLimit);
  const notFound = () => apiError(404, 'NOT_FOUND', '请求的接口或项目不存在');

  async function handler(req, res) {
    let logRoute = 'static';
    try {
      applySecurityHeaders(req, res, options);
      handleCors(req, res, options);
      const [pathname, query] = req.url.split(/\?(.*)/s);
      if (pathname !== '/api' && !pathname.startsWith('/api/')) return await serve(req, res);
      const params = new URLSearchParams(query);
      const route = /^\/api\/projects\/[^/]+$/.test(pathname) ? '/api/projects/:slug' : pathname;
      const methods = routeMethods.get(route);
      logRoute = methods ? route : '/api';
      res.setHeader('Cache-Control', 'no-store');
      if (!methods) throw notFound();
      if (req.method === 'OPTIONS') {
        const allow = [...methods, 'OPTIONS'].join(', ');
        res.setHeader('Allow', allow);
        if (res.getHeader('Access-Control-Allow-Origin')) res.setHeader('Access-Control-Allow-Methods', allow);
        res.statusCode = 204;
        res.end();
        return;
      }
      if (!methods.includes(req.method)) {
        res.setHeader('Allow', [...methods, 'OPTIONS'].join(', '));
        throw apiError(405, 'METHOD_NOT_ALLOWED', '此接口不支持该请求方法');
      }
      const ok = data => send(req, res, 200, { ok: true, data });
      switch (route) {
        case '/api/health':
          return send(req, res, 200, { ok: true, status: 'healthy', service: 'ordior-official-site', version: '1.0.0',
            timestamp: new Date().toISOString(), uptimeSeconds: process.uptime(), storageEngine: store.storageEngine });
        case '/api/overview': return ok(await store.getOverview());
        case '/api/workshop': return ok(await store.getWorkshop());
        case '/api/survey-insights': return ok(await store.getSurveyInsights());
        case '/api/projects': return ok(await store.listProjects({ category: params.get('category') ?? '' }));
        case '/api/projects/:slug': {
          let slug;
          try { slug = decodeURIComponent(pathname.slice('/api/projects/'.length)); }
          catch { throw apiError(400, 'BAD_REQUEST', '项目路径编码无效'); }
          const project = await store.getProjectBySlug(slug);
          if (!project) throw notFound();
          return ok(project);
        }
        case '/api/inquiries': {
          const rate = checkRate(getClientIp(req, options));
          if (!rate.allowed) {
            req.resume();
            res.setHeader('Retry-After', rate.retryAfterSeconds);
            throw apiError(429, 'RATE_LIMITED', '提交过于频繁，请稍后重试');
          }
          const result = validateAndSanitizeInquiry(await readJsonBody(req));
          if (result.honeypotTriggered) return send(req, res, 202, { ok: true, data: { ignored: true } });
          if (!result.valid) return send(req, res, 400, { ok: false, error: result.error });
          const { id, referenceCode, inquiryType, createdAt } = await store.createInquiry(result.value);
          return send(req, res, 201, { ok: true, data: { id, referenceCode, inquiryType, createdAt, message: '已收到您的洽谈信息，请保留回执编号。' } });
        }
        case '/api/inquiries/summary': return ok(await store.getInquiriesSummary());
        case '/api/admin/inquiries': {
          const ip = getClientIp(req, options);
          const pre = checkAdminRate(ip, undefined, { record: false });
          if (!pre.allowed) {
            req.resume();
            res.setHeader('Retry-After', pre.retryAfterSeconds);
            throw apiError(429, 'RATE_LIMITED', '管理访问尝试过于频繁，请稍后重试');
          }
          const auth = verifyAdminAuth(req, options.adminToken);
          if (!auth.authorized) {
            if (auth.statusCode === 401) {
              checkAdminRate(ip);
              res.setHeader('WWW-Authenticate', 'Bearer realm="ordior-admin"');
            }
            throw apiError(auth.statusCode, auth.code, auth.message);
          }
          const inquiryType = params.get('inquiryType') ?? '';
          if (inquiryType && !inquiryTypes.includes(inquiryType)) throw apiError(400, 'VALIDATION_ERROR', '请选择有效的洽谈类型');
          return ok(await store.listAdminInquiries({ limit: pageNumber(params, 'limit', 50, 200),
            offset: pageNumber(params, 'offset', 0), inquiryType }));
        }
      }
    } catch (error) {
      if ((error?.code === 'ERR_STREAM_PREMATURE_CLOSE' || error?.code === 'ECONNRESET')
          && (res.destroyed || res.writableEnded || req.socket?.destroyed)) return;
      if (res.headersSent || res.destroyed) { res.destroy(); return; }
      res.setHeader('Cache-Control', 'no-store');
      if ([413, 415, 429].includes(error?.statusCode) || error?.code === 'INVALID_CONTENT_LENGTH') res.setHeader('Connection', 'close');
      if (error?.statusCode >= 400 && error.statusCode < 500 || error?.code === 'ADMIN_AUTH_UNCONFIGURED') {
        return send(req, res, error.statusCode, { ok: false, error: { code: error.code, message: error.message } });
      }
      (options.onError ?? console.error)(JSON.stringify({
        level: 'error', timestamp: new Date().toISOString(), method: req.method,
        route: logRoute, code: error?.code === 'INVALID_ARCHIVE' ? 'INVALID_ARCHIVE' : 'INTERNAL_ERROR',
      }));
      return send(req, res, 500, { ok: false, error: { code: 'INTERNAL_ERROR', message: '服务器内部错误' } });
    }
  }

  // Exercise the same handler with Node streams, without opening a listening socket.
  async function dispatch({ method = 'GET', url = '/', headers = {}, body } = {}) {
    const raw = body === undefined ? [] : [typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)];
    const req = Readable.from(raw, { objectMode: false });
    Object.assign(req, { method: method.toUpperCase(), url, socket: { remoteAddress: '127.0.0.1' },
      headers: Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)])) });
    const responseHeaders = Object.create(null);
    const chunks = [];
    const res = new Writable({ write(chunk, encoding, callback) { chunks.push(Buffer.from(chunk)); callback(); } });
    Object.assign(res, { statusCode: 200, setHeader(key, value) { responseHeaders[key.toLowerCase()] = String(value); },
      getHeader(key) { return responseHeaders[key.toLowerCase()]; } });
    await handler(req, res);
    await finished(res);
    const rawBody = Buffer.concat(chunks);
    const text = rawBody.toString('utf8');
    return { statusCode: res.statusCode, headers: responseHeaders, rawBody, text, json: () => JSON.parse(text) };
  }
  return { handler, dispatch, store, close: () => store.close() };
}
