import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { renderProductPage } from './playwright-renderer.ts';

const token = process.env.PLAYWRIGHT_RENDER_TOKEN;
if (!token || token.length < 32) throw new Error('Set PLAYWRIGHT_RENDER_TOKEN to a random secret of at least 32 characters.');
let running = false;
const port = Number(process.env.PORT || 3001);
const server = createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  const reply = (status: number, body: unknown) => { res.writeHead(status); res.end(JSON.stringify(body)); };
  if (req.url === '/health' && req.method === 'GET') { reply(200, { status: 'ok' }); return; }
  const supplied = Buffer.from(req.headers.authorization || '');
  const expected = Buffer.from(`Bearer ${token}`);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) { reply(401, { error: 'Unauthorized' }); return; }
  if (req.url !== '/render' || req.method !== 'POST') { reply(404, { error: 'Not found' }); return; }
  if (running) { reply(429, { error: 'Renderer is busy. Please retry shortly.' }); return; }
  running = true;
  try {
    const chunks: Buffer[] = []; let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 8192) { reply(413, { error: 'Request too large' }); return; }
      chunks.push(Buffer.from(chunk));
    }
    const { url } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (typeof url !== 'string' || url.length > 2048) { reply(400, { error: 'A product URL is required.' }); return; }
    reply(200, await renderProductPage(url));
  } catch {
    reply(422, { error: 'Could not render this product. The store may be unavailable or block automated reads.' });
  } finally { running = false; }
});
server.requestTimeout = 10000;
server.headersTimeout = 10000;
server.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`Product renderer listening on port ${port}`));
