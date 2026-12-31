import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { request as httpsRequest } from 'node:https';
const REQUEST_TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 4;

function isPrivateIp(address: string) {
  const family = isIP(address);
  if (family === 4) {
    const [a,b] = address.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 192 && b === 0) || (a === 192 && b === 2) || (a === 198 && (b === 18 || b === 19 || b === 51)) ||
      (a === 203 && b === 0);
  }
  if (family === 6) {
    const ip = address.toLowerCase();
    if (ip.startsWith('::ffff:')) return isPrivateIp(ip.slice(7));
    return ip === '::' || ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') ||
      /^fe[89ab]/.test(ip) || ip.startsWith('ff') || ip.startsWith('2001:db8:');
  }
  return true;
}

export async function assertPublicUrl(raw: string) {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error('Enter a valid product URL.'); }
  if (url.protocol !== 'https:') throw new Error('For safety, product links must use HTTPS.');
  if (url.username || url.password || url.port) throw new Error('This product URL format is not supported.');
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || host === 'localhost' || /\.(localhost|local|internal|test|invalid)$/.test(host)) throw new Error('This host cannot be fetched.');
  if (isIP(host)) throw new Error('IP-address links are not supported.');
  let addresses: Array<{ address: string; family: number }>;
  try { addresses = await lookup(host, { all: true, verbatim: true }); }
  catch { throw new Error('The store could not be reached.'); }
  if (!addresses.length || addresses.some(item => isPrivateIp(item.address))) throw new Error('This host cannot be fetched.');
  return url;
}

export async function fetchPublic(url: URL, accept: string, maxBytes: number) {
  let current = url;
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    const validated = await assertPublicUrl(current.toString());
    const response = await requestOnce(validated, accept, maxBytes);
    if ([301,302,303,307,308].includes(response.status)) {
      const rawLocation = response.headers.location;
      const location = Array.isArray(rawLocation) ? rawLocation[0] : rawLocation;
      if (!location || redirects === MAX_REDIRECTS) throw new Error('The store redirected too many times.');
      current = new URL(location, current);
      continue;
    }
    if (response.status < 200 || response.status >= 300) throw new Error(`The store returned HTTP ${response.status}. You can still enter the item manually.`);
    const length = Number(response.headers['content-length'] || 0);
    if (length > maxBytes) throw new Error('The store response is too large to preview.');
    const bytes = response.bytes;
    if (bytes.byteLength > maxBytes) throw new Error('The store response is too large to preview.');
    return { response, bytes, url: current };
  }
  throw new Error('The store could not be reached.');
}

async function requestOnce(url: URL, accept: string, maxBytes: number, userAgent = 'vvr-personal-app product preview') {
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(item => isPrivateIp(item.address))) throw new Error('This host cannot be fetched.');
  const selected = addresses[0];
  return new Promise<{ status: number; headers: Record<string, string | string[] | undefined>; bytes: Uint8Array }>((resolve, reject) => {
    const req = httpsRequest(url, {
      method: 'GET', servername: url.hostname,
      lookup: (_hostname, options, callback) => {
        if (typeof options === 'object' && options?.all) callback(null, [selected]);
        else callback(null, selected.address, selected.family);
      },
      headers: { Accept: accept, 'Accept-Encoding': 'identity', 'User-Agent': userAgent },
    }, response => {
      const status = response.statusCode || 502;
      const location = response.headers.location;
      if ([301,302,303,307,308].includes(status)) { response.resume(); resolve({ status, headers: { location }, bytes: new Uint8Array() }); return; }
      const chunks: Buffer[] = []; let total = 0; let failed = false;
      response.on('data', chunk => {
        total += chunk.length;
        if (total > maxBytes) { failed = true; req.destroy(new Error('Response too large')); return; }
        chunks.push(Buffer.from(chunk));
      });
      response.on('end', () => {
        if (!failed) resolve({ status, headers: response.headers, bytes: new Uint8Array(Buffer.concat(chunks)) });
      });
      response.on('error', error => { if (!failed) reject(error); });
    });
    req.setTimeout(REQUEST_TIMEOUT_MS, () => req.destroy(new Error('Request timed out')));
    req.on('error', () => reject(new Error('The store did not respond. You can still enter the item manually.')));
    req.end();
  });
}

// Return redirects unchanged so the browser follows them through its guarded route.
export async function fetchBrowserResource(rawUrl: string, accept: string, maxBytes: number, userAgent: string) {
  return requestOnce(await assertPublicUrl(rawUrl), accept, maxBytes, userAgent);
}
