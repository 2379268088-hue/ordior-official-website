import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { inquiryTypes } from './store.mjs';

export const apiError = (statusCode, code, message) => Object.assign(new Error(message), { statusCode, code });
const methods = 'GET, HEAD, POST, OPTIONS';

export function applySecurityHeaders(req, res, options = {}) {
  const headers = {
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  const production = options.production ?? (process.env.NODE_ENV === 'production');
  const hops = trustedProxyHops(options);
  const proto = hops && String(req.headers['x-forwarded-proto'] ?? '').split(',').at(-hops)?.trim().toLowerCase();
  if (production && (req.socket?.encrypted || proto === 'https')) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
}

export function vary(res, name) {
  const fields = new Set(String(res.getHeader('Vary') ?? '').split(',').map(v => v.trim()).filter(Boolean));
  fields.add(name);
  res.setHeader('Vary', [...fields].join(', '));
}

export function handleCors(req, res, options = {}) {
  const config = options.allowedOrigins ?? process.env.CORS_ORIGIN ?? '';
  const allowed = (Array.isArray(config) ? config : config.split(',')).map(v => v.trim()).filter(Boolean);
  if (allowed.length) vary(res, 'Origin');
  const origin = req.headers.origin;
  if (origin && (allowed.includes('*') || allowed.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', allowed.includes('*') ? '*' : origin);
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
}

export async function readJsonBody(req, maxBytes = 65536) {
  const mediaType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    req.resume();
    throw apiError(415, 'UNSUPPORTED_MEDIA_TYPE', '请求须使用 Content-Type: application/json');
  }
  function tooLarge() {
    req.resume();
    return apiError(413, 'PAYLOAD_TOO_LARGE', '请求体大小不能超过 64KB');
  }
  const length = req.headers['content-length'];
  const badLength = () => apiError(400, 'INVALID_CONTENT_LENGTH', '请求体字节数与长度声明无效或不符');
  if (length !== undefined && !/^\d+$/.test(length)) { req.resume(); throw badLength(); }
  if (Number(length) > maxBytes) throw tooLarge();
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > maxBytes) throw tooLarge();
    chunks.push(bytes);
  }
  if (length !== undefined && size !== Number(length)) throw badLength();
  let payload;
  try { payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))); }
  catch { throw apiError(400, 'INVALID_JSON', '请求体须为合法的 JSON 对象'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw apiError(400, 'VALIDATION_ERROR', '请求体须为合法的 JSON 对象');
  }
  return payload;
}

function normalizeIp(ip) {
  if (isIP(ip) !== 6 || ip.includes('%')) return ip;
  const canonical = new URL('http://[' + ip + ']').hostname.slice(1, -1);
  const mapped = /^::ffff:([\da-f]+):([\da-f]+)$/.exec(canonical);
  if (!mapped) return canonical;
  return mapped.slice(1).flatMap(word => {
    const n = parseInt(word, 16);
    return [n >> 8, n & 255];
  }).join('.');
}

function trustedProxyHops(options = {}) {
  const raw = options.trustProxy ?? process.env.TRUSTED_PROXY_HOPS
    ?? (process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === '1' ? 1 : 0);
  const hops = raw === true ? 1 : raw === false ? 0 : Number(raw);
  return Number.isSafeInteger(hops) && hops > 0 ? hops : 0;
}

export function getClientIp(req, options = {}) {
  const socketIp = normalizeIp(req.socket?.remoteAddress || '127.0.0.1');
  const hops = trustedProxyHops(options);
  const forwarded = req.headers['x-forwarded-for'];
  if (!hops || typeof forwarded !== 'string') return socketIp;
  const candidate = forwarded.split(',').at(-hops)?.trim();
  return candidate && !candidate.includes('%') && isIP(candidate) ? normalizeIp(candidate) : socketIp;
}

export function createRateLimiter({ windowMs = 60_000, maxRequests = 15, maxKeys = 10_000 } = {}) {
  if (!Number.isSafeInteger(maxKeys) || maxKeys < 1) throw new RangeError('maxKeys must be a positive integer');
  const clients = new Map();
  let sweepAt = 0;
  return function check(key, now = Date.now(), { record = true } = {}) {
    const cutoff = now - windowMs;
    if (now >= sweepAt) {
      for (const [key, times] of clients) {
        if (times.at(-1) <= cutoff) clients.delete(key);
      }
      sweepAt = now + windowMs;
    }
    const times = (clients.get(key) ?? []).filter(t => t > cutoff);
    const allowed = times.length < maxRequests;
    if (allowed && record) times.push(now);
    clients.delete(key);
    if (times.length) {
      while (clients.size >= maxKeys) clients.delete(clients.keys().next().value);
      clients.set(key, times);
    }
    return { allowed, remaining: Math.max(0, maxRequests - times.length), limit: maxRequests,
      retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(((times[0] ?? now) + windowMs - now) / 1000)) };
  };
}

const sanitize = value => value.replace(/\r\n/g, '\n').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();

export function validateAndSanitizeInquiry(payload) {
  const trap = payload.website;
  if (typeof trap === 'string' ? trap.trim() : trap) return { honeypotTriggered: true };
  const fields = {};
  const value = {};
  function field(key, min, max) {
    const raw = payload[key];
    if (min === 0 && raw == null) { value[key] = null; return; }
    if (typeof raw !== 'string') { fields[key] = '请填写文本'; return; }
    if (!raw.isWellFormed()) { fields[key] = '文本包含无效的 Unicode 字符'; return; }
    const clean = sanitize(raw);
    const length = [...clean].length;
    if (length < min || length > max) fields[key] = `请填写 ${min} 至 ${max} 个字符`;
    value[key] = clean || null;
  }
  value.inquiryType = typeof payload.inquiryType === 'string' ? sanitize(payload.inquiryType) : null;
  if (!inquiryTypes.includes(value.inquiryType)) fields.inquiryType = '请选择有效的洽谈类型';
  field('name', 2, 80);
  field('contact', 5, 120);
  field('message', 10, 2000);
  field('organization', 0, 120);
  field('email', 0, 160);
  field('projectScope', 0, 160);
  if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.email)) fields.email = '请填写有效的邮箱地址';
  if (Object.keys(fields).length) return { valid: false, error: { code: 'VALIDATION_ERROR', message: '提交信息校验未通过，请检查填写内容。', fields } };
  return { valid: true, value };
}

export function verifyAdminAuth(req, expectedToken) {
  const token = (expectedToken ?? process.env.ADMIN_TOKEN ?? '').trim();
  if (!token) return { authorized: false, statusCode: 503, code: 'ADMIN_AUTH_UNCONFIGURED', message: '服务端尚未配置管理访问凭证' };
  const match = /^Bearer +([^\s]+)$/i.exec(req.headers.authorization ?? '');
  const digest = value => createHash('sha256').update(value).digest();
  if (match && timingSafeEqual(digest(match[1]), digest(token))) return { authorized: true };
  return { authorized: false, statusCode: 401, code: 'UNAUTHORIZED', message: '缺少有效的 Bearer 访问凭证' };
}
