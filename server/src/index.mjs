import http from 'node:http';
import { createApp } from './app.mjs';

if (process.env.NODE_ENV === 'production' && !process.env.DATA_DIR) {
  console.warn('[ordior-server] Set DATA_DIR to a persistent disk path to retain inquiries across deployments.');
}
const app = await createApp();
let closing = false;
const activeResponses = new Set();
const server = http.createServer((req, res) => {
  if (closing) res.setHeader('Connection', 'close');
  activeResponses.add(res);
  res.once('close', () => activeResponses.delete(res));
  return app.handler(req, res);
});
server.keepAliveTimeout = 15_000;
server.headersTimeout = 20_000;
server.requestTimeout = 30_000;
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 3000);
server.listen(port, host, () => {
  console.log(`[ordior-server] listening on http://${host}:${server.address().port} (storage=${app.store.storageEngine})`);
});

function shutdown() {
  if (closing) return;
  closing = true;
  for (const res of activeResponses) {
    if (!res.headersSent) res.setHeader('Connection', 'close');
  }
  const forceClose = setTimeout(() => server.closeAllConnections?.(), 10_000).unref();
  const forceExit = setTimeout(() => process.exit(1), 20_000).unref();
  server.close(async error => {
    try { await app.close(); } catch { process.exitCode = 1; }
    if (error) process.exitCode = 1;
    clearTimeout(forceClose);
    clearTimeout(forceExit);
  });
  server.closeIdleConnections?.();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
