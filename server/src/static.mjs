import * as fs from 'node:fs/promises';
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
const htmlMediaRanges = new Set(['text/html', 'application/xhtml+xml', 'text/*', '*/*']);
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

function acceptsGzip(header = '') {
  return header.split(',').some(entry => {
    const [encoding, quality = 'q=1'] = entry.trim().toLowerCase().split(/\s*;\s*/);
    return encoding === 'gzip' && Number(quality.replace(/^q=/, '')) > 0;
  });
}

function acceptsHtml(header = '') {
  if (!header.trim()) return true;
  return header.split(',').some(entry => htmlMediaRanges.has(entry.split(';', 1)[0].trim().toLowerCase()));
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
    if (pathname.includes('\\') || pathname.split('/').some(part => part.startsWith('.'))) throw missing();
    if (/^\/api(?:\/|$)/.test(pathname)) throw missing();

    let root;
    try { root = await fs.realpath(publicDir); }
    catch (error) { if (absent(error)) throw missing(); throw error; }
    let filename = await resolveFile(root, path.resolve(root, '.' + pathname));
    if (!filename && !path.extname(pathname.replace(/\/+$/, '')) && acceptsHtml(req.headers.accept)) {
      filename = await resolveFile(root, path.join(root, 'index.html'));
      if (filename) vary(res, 'Accept');
    }
    if (!filename) throw missing();

    const file = await fs.open(filename, 'r');
    try {
      const { size, mtimeMs } = await file.stat();
      const ext = path.extname(filename).slice(1).toLowerCase();
      const textual = textTypes.has(ext);
      const gzip = textual && size >= 256 && acceptsGzip(req.headers['accept-encoding']);
      const etag = `W/"${size.toString(16)}-${mtimeMs.toString(16)}${gzip ? '-gzip' : ''}"`;
      res.setHeader('ETag', etag);
      res.setHeader('Cache-Control', ext === 'html' ? 'public, max-age=0, must-revalidate' : 'public, max-age=3600, stale-while-revalidate=86400');
      res.setHeader('Content-Type', (Object.hasOwn(mime, ext) ? mime[ext] : 'application/octet-stream') + (textual ? '; charset=utf-8' : ''));
      if (textual) vary(res, 'Accept-Encoding');
      if (gzip) res.setHeader('Content-Encoding', 'gzip');
      const tags = (req.headers['if-none-match'] ?? '').split(',').map(tag => tag.trim().replace(/^W\//, ''));
      if (tags.includes('*') || tags.includes(etag.slice(2))) {
        res.statusCode = 304;
        res.end();
        return;
      }
      if (!gzip) res.setHeader('Content-Length', size);
      if (req.method === 'HEAD') { res.end(); return; }
      const stream = file.createReadStream();
      if (gzip) await pipeline(stream, createGzip(), res);
      else await pipeline(stream, res);
    } finally {
      await file.close();
    }
  };
}
