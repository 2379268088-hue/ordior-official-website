import * as fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { apiError, vary } from './security.mjs';

const mime = {
  html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript',
  json: 'application/json', map: 'application/json', webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff',
  ttf: 'font/ttf', otf: 'font/otf', txt: 'text/plain', xml: 'application/xml',
};
const textTypes = new Set(['html', 'css', 'js', 'mjs', 'json', 'map', 'webmanifest', 'svg', 'txt', 'xml']);
const missing = () => apiError(404, 'NOT_FOUND', '请求的静态资源不存在');
const invalid = () => apiError(400, 'BAD_REQUEST', '资源路径无效');
const absent = error => error.code === 'ENOENT' || error.code === 'ENOTDIR';

function checkedPath(root, target) {
  const relative = path.relative(root, target);
  if (path.isAbsolute(relative) || relative.split(path.sep).some(part => part.startsWith('.'))) throw missing();
  return target;
}

async function resolveFile(root, candidate) {
  try {
    let actual = checkedPath(root, await fs.realpath(checkedPath(root, candidate)));
    let stat = await fs.stat(actual);
    if (stat.isDirectory()) {
      actual = checkedPath(root, await fs.realpath(path.join(actual, 'index.html')));
      stat = await fs.stat(actual);
    }
    if (!stat.isFile()) throw missing();
    return actual;
  } catch (error) {
    if (absent(error)) return null;
    if (error.code === 'ELOOP' || error.code === 'EACCES') throw missing();
    throw error;
  }
}

function splitHeader(value, delimiter) {
  const parts = [];
  let start = 0, quoted = false;
  for (let i = 0; i < value.length; i++) {
    if (quoted && value[i] === '\\') i++;
    else if (value[i] === '"') quoted = !quoted;
    else if (!quoted && value[i] === delimiter) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (!quoted) parts.push(value.slice(start).trim());
  return parts;
}

function weights(header, html = false) {
  const result = new Map();
  // Delimiters inside quoted parameter values are data.
  for (const entry of splitHeader(header.toLowerCase(), ',')) {
    const [name, ...params] = splitHeader(entry, ';');
    let quality = 1;
    let matches = true;
    let charset = '';
    for (const param of params) {
      if (/^q\s*=/.test(param)) {
        const match = /^q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(param);
        quality = match ? Number(match[1]) : 0;
      } else if (html && /^charset\s*=\s*(?:utf-8|"utf-8")$/.test(param)) {
        charset = ';charset=utf-8';
      } else {
        matches = false;
      }
    }
    const key = name + charset;
    if (matches) result.set(key, Math.max(result.get(key) ?? 0, quality));
  }
  return result;
}

function acceptsHtml(header = '') {
  if (!header.trim()) return true;
  const q = weights(header, true);
  // XHTML alone historically requests the browser shell. HTML ranges take priority.
  for (const range of ['text/html', 'text/*', '*/*', 'application/xhtml+xml']) {
    const weight = q.get(range + ';charset=utf-8') ?? q.get(range);
    if (weight !== undefined) return weight > 0;
  }
  return false;
}

function selectGzip(header = '', textual, size) {
  if (!header.trim()) return false;
  const q = weights(header);
  const gzip = textual ? (q.get('gzip') ?? q.get('*') ?? 0) : 0;
  const identity = q.get('identity') ?? (q.get('*') === 0 ? 0 : 1);
  if (!identity && !gzip) throw apiError(406, 'NOT_ACCEPTABLE', '没有可接受的资源编码');
  if (!gzip) return false;
  if (!identity || (q.has('identity') && gzip !== identity)) return gzip > identity;
  return size >= 256;
}

export function createStaticHandler(options = {}) {
  const publicDir = options.publicDir ?? fileURLToPath(new URL('../../public', import.meta.url));
  return async function serve(req, res) {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.setHeader('Allow', 'GET, HEAD');
      throw apiError(405, 'METHOD_NOT_ALLOWED', '此资源仅支持 GET 和 HEAD');
    }
    if (req.url.includes('\0') || /%00/i.test(req.url)) throw invalid();
    let pathname;
    try {
      pathname = decodeURIComponent(req.url.split('?')[0]);
    } catch { throw invalid(); }
    if (!pathname.startsWith('/') || pathname.includes('\0')) throw invalid();
    if (pathname.startsWith('//')) throw missing();
    if (pathname.includes('\\') || pathname.split('/').some(part => part.startsWith('.'))) throw missing();
    if (/^\/api(?:\/|$)/.test(pathname)) throw missing();

    let root;
    try { root = await fs.realpath(publicDir); }
    catch (error) { if (absent(error)) throw missing(); throw error; }
    let filename = await resolveFile(root, path.resolve(root, '.' + pathname));
    if (!filename && !path.extname(pathname.replace(/\/+$/, ''))) {
      vary(res, 'Accept');
      if (acceptsHtml(req.headers.accept)) filename = await resolveFile(root, path.join(root, 'index.html'));
    }
    if (!filename) throw missing();

    const file = await fs.open(filename, 'r');
    try {
      const ext = path.extname(filename).slice(1).toLowerCase();
      const html = ext === 'html' ? await file.readFile() : null;
      const stat = html ? null : await file.stat();
      const size = html ? html.length : stat.size;
      const textual = textTypes.has(ext);
      vary(res, 'Accept-Encoding');
      const gzip = selectGzip(req.headers['accept-encoding'], textual, size);
      const version = html ? createHash('sha256').update(html).digest('base64url') : `${size.toString(16)}-${stat.mtimeMs.toString(16)}`;
      const etag = `W/"${version}${gzip ? '-gzip' : ''}"`;
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', ext === 'html' ? 'public, max-age=0, must-revalidate' : 'public, max-age=3600, stale-while-revalidate=86400');
      res.setHeader('Content-Type', (Object.hasOwn(mime, ext) ? mime[ext] : 'application/octet-stream') + (textual ? '; charset=utf-8' : ''));
      if (gzip) res.setHeader('Content-Encoding', 'gzip');
      const tags = (req.headers['if-none-match'] ?? '').split(',').map(tag => tag.trim().replace(/^W\//, ''));
      if (tags.includes('*') || tags.includes(etag.slice(2))) {
        res.statusCode = 304;
        res.end();
        return;
      }
      if (!gzip) res.setHeader('Content-Length', size);
      if (req.method === 'HEAD') { res.end(); return; }
      const stream = html ? Readable.from([html]) : file.createReadStream();
      if (gzip) await pipeline(stream, createGzip(), res);
      else await pipeline(stream, res);
    } finally {
      await file.close();
    }
  };
}
