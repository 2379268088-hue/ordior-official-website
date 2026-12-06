import http from 'node:http';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { realpathSync } from 'node:fs';
import { createApp } from './app.mjs';

export function createSiteServer(app) {
  const handlers = new Set();
  const responses = new Set();
  let closing;
  const server = http.createServer((req, res) => {
    if (closing) res.setHeader('Connection', 'close');
    responses.add(res);
    res.once('close', () => responses.delete(res));
    const handling = app.handler(req, res);
    handlers.add(handling);
    handling.then(() => handlers.delete(handling), () => { handlers.delete(handling); res.destroy(); });
  });
  server.keepAliveTimeout = 15_000;
  server.headersTimeout = 20_000;
  server.requestTimeout = 30_000;

  function shutdown() {
    if (closing) return closing;
    for (const res of responses) {
      if (!res.headersSent) res.setHeader('Connection', 'close');
    }
    closing = new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
      server.closeIdleConnections();
    }).finally(async () => {
      await Promise.allSettled(handlers);
      await app.close();
    });
    return closing;
  }
  return { server, shutdown };
}

async function main() {
  const host = process.env.HOST || '0.0.0.0';
  const portText = process.env.PORT ?? '3000';
  const port = Number(portText);
  if (!/^\d+$/.test(portText) || !Number.isInteger(port) || port > 65535) {
    throw new RangeError('PORT must be a decimal integer between 0 and 65535');
  }
  if (process.env.NODE_ENV === 'production' && !process.env.DATA_DIR) {
    console.warn('[ordior-server] Set DATA_DIR to a persistent disk path to retain inquiries across deployments.');
  }
  const app = await createApp();
  const { server, shutdown } = createSiteServer(app);
  try {
    await once(server.listen(port, host), 'listening');
  } catch (error) {
    await app.close();
    throw error;
  }
  const hostname = host.includes(':') ? '[' + host + ']' : host;
  console.log(`[ordior-server] listening on http://${hostname}:${server.address().port} (storage=${app.store.storageEngine})`);

  let stopping = false;
  function onSignal() {
    if (stopping) return;
    stopping = true;
    const forceClose = setTimeout(() => server.closeAllConnections(), 10_000).unref();
    const forceExit = setTimeout(() => process.exit(1), 20_000);
    shutdown().catch(() => { process.exitCode = 1; }).finally(() => {
      clearTimeout(forceClose);
      clearTimeout(forceExit);
    });
  }
  process.on('SIGTERM', onSignal);
  process.on('SIGINT', onSignal);
}

if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) await main();
