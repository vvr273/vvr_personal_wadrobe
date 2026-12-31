import { assertPublicUrl, fetchPublic } from '../server/safe-fetch.ts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { parse } from 'parse5';

const MAX_HTML_BYTES = 2_000_000;
const MAX_IMAGE_BYTES = 1_600_000;

type Preview = {
  title?: string; brand?: string; category?: string; colour?: string; material?: string;
  price?: string; currency?: string; size?: string; availability?: string; rating?: string;
  returnPolicy?: string; description?: string; imageUrl?: string; imageDataUrl?: string;
};


function text(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') return undefined;
  const clean = String(value).replace(/\s+/g, ' ').trim();
  return clean ? clean.slice(0, 1200) : undefined;
}

function firstText(...values: unknown[]) { return values.map(text).find(Boolean); }
function numericPrice(...values: unknown[]) {
  const value = firstText(...values);
  if (!value) return undefined;
  const cleaned = value.replace(/,/g, '').replace(/[^\d.\-]/g, '');
  return /^-?\d+(\.\d+)?$/.test(cleaned) ? cleaned : undefined;
}
function friendlyAvailability(value: unknown) {
  const raw = text(value);
  if (!raw) return undefined;
  const tail = raw.split(/[\/#]/).at(-1)?.replace(/([a-z])([A-Z])/g, '$1 $2');
  return tail?.replace(/_/g, ' ') || undefined;
}
function friendlyReturn(value: unknown) {
  const raw = text(value);
  if (!raw) return undefined;
  return raw.replace(/^https?:\/\/schema\.org\//i, '').replace(/([a-z])([A-Z])/g, '$1 $2');
}
function typeHas(value: unknown, name: string) {
  const types = Array.isArray(value) ? value : [value];
  return types.some(item => typeof item === 'string' && item.toLowerCase().split(/[\/#]/).at(-1) === name.toLowerCase());
}
function findProducts(value: any, found: any[] = [], visited = new Set<any>()) {
  if (!value || typeof value !== 'object' || visited.has(value)) return found;
  visited.add(value);
  if (typeHas(value['@type'], 'Product')) found.push(value);
  for (const child of Array.isArray(value) ? value : Object.values(value)) findProducts(child, found, visited);
  return found;
}
function attributes(node: any) {
  return Object.fromEntries((node.attrs || []).map((attribute: any) => [attribute.name.toLowerCase(), attribute.value]));
}
function childNodes(node: any): any[] { return [...(node.childNodes || []), ...(node.content?.childNodes || [])]; }
function textContent(node: any): string { return node.nodeName === '#text' ? node.value || '' : childNodes(node).map(textContent).join(''); }
function allNodes(root: any) {
  const result: any[] = []; const stack = [root];
  while (stack.length) { const node = stack.pop(); result.push(node); stack.push(...childNodes(node)); }
  return result;
}
function meta(document: any, ...names: string[]) {
  const wanted = names.map(name => name.toLowerCase());
  for (const node of document) {
    if (node.tagName !== 'meta') continue;
    const attrs = attributes(node);
    if (wanted.includes((attrs.property || attrs.name || '').toLowerCase()) && attrs.content?.trim()) return attrs.content.trim();
  }
}
function itemProp(document: any, name: string) {
  for (const node of document) {
    const props = attributes(node).itemprop?.toLowerCase().split(/\s+/) || [];
    if (!props.includes(name.toLowerCase())) continue;
    const attrs = attributes(node);
    const value = attrs.content || attrs.value || attrs.href || attrs.src || textContent(node);
    if (text(value)) return text(value);
  }
}
function brandName(value: any) { return firstText(value?.name, value?.legalName, value); }
function imageUrl(value: any, base: URL): string | undefined {
  const candidate = Array.isArray(value) ? value[0] : value?.url || value?.contentUrl || value;
  if (typeof candidate !== 'string') return undefined;
  try { const parsed = new URL(candidate, base); return parsed.protocol === 'https:' ? parsed.toString() : undefined; }
  catch { return undefined; }
}
function productFromUrl(url: URL): Preview {
  const parts = url.pathname.split('/').filter(Boolean).map(part => {
    try { return decodeURIComponent(part).replace(/\+/g, ' '); } catch { return part.replace(/\+/g, ' '); }
  }).filter(part => !/^\d+$/.test(part) && !['buy','product','products','item','p'].includes(part.toLowerCase()));
  const slug = [...parts].sort((a,b) => b.length - a.length)[0] || '';
  const title = slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, letter => letter.toUpperCase());
  const words = `${slug} ${parts.join(' ')}`.toLowerCase();
  const category = words.includes('polo') ? 'Polo' : /t[ -]?shirt|\btee\b/.test(words) ? 'T-shirt' : words.includes('jean') ? 'Jeans' : words.includes('chino') ? 'Chinos' : words.includes('trouser') || words.includes('pant') ? 'Trousers' : words.includes('shoe') || words.includes('sneaker') ? 'Shoes' : words.includes('short') ? 'Shorts' : undefined;
  const brandSlug = url.hostname.endsWith('myntra.com') ? parts[1] : undefined;
  const brand = brandSlug?.replace(/[-_]+/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase());
  return { title: title || undefined, brand, category };
}

function parseProduct(html: string, pageUrl: URL): { product: Preview; imageUrl?: string } {
  const document = allNodes(parse(html));
  const products: any[] = [];
  for (const node of document) {
    if (node.tagName !== 'script' || attributes(node).type?.toLowerCase() !== 'application/ld+json') continue;
    try { findProducts(JSON.parse(textContent(node)), products); } catch { /* ignore incomplete structured data */ }
  }
  const p = products[0] || {};
  const offers = Array.isArray(p.offers) ? p.offers[0] || {} : p.offers || {};
  const priceSpec = offers.priceSpecification || {};
  const aggregate = p.aggregateRating || {};
  const returnPolicy = offers.hasMerchantReturnPolicy || {};
  const brand = brandName(p.brand) || meta(document, 'product:brand', 'og:brand') || itemProp(document, 'brand');
  const selectedImage = imageUrl(p.image, pageUrl) || imageUrl(meta(document, 'og:image', 'og:image:url', 'twitter:image'), pageUrl) || imageUrl(itemProp(document, 'image'), pageUrl);
  const color = firstText(p.color, p.colour, meta(document, 'product:color', 'product:colour'), itemProp(document, 'color'));
  const product: Preview = {
    title: firstText(p.name, meta(document, 'og:title', 'twitter:title'), itemProp(document, 'name'), textContent(document.find((node: any) => node.tagName === 'title') || {})),
    brand,
    category: firstText(p.category, meta(document, 'product:category'), itemProp(document, 'category')),
    colour: color,
    material: firstText(p.material, itemProp(document, 'material')),
    price: numericPrice(offers.price, priceSpec.price, meta(document, 'product:price:amount', 'og:price:amount'), itemProp(document, 'price')),
    currency: firstText(offers.priceCurrency, priceSpec.priceCurrency, meta(document, 'product:price:currency', 'og:price:currency'), itemProp(document, 'priceCurrency')),
    size: firstText(p.size, itemProp(document, 'size')),
    availability: friendlyAvailability(firstText(offers.availability, meta(document, 'product:availability'), itemProp(document, 'availability'))),
    rating: firstText(aggregate.ratingValue, itemProp(document, 'ratingValue')),
    returnPolicy: friendlyReturn(firstText(returnPolicy.name, returnPolicy.returnPolicyCategory, returnPolicy.merchantReturnDays)),
    description: firstText(p.description, meta(document, 'og:description', 'description'), itemProp(document, 'description')),
    imageUrl: selectedImage,
  };
  // Stores sometimes return an error/challenge document with HTTP 200.
  // Its title and logo must never be imported as a garment.
  if (!products.length && /site maintenance|under maintenance|access denied|just a moment|verify (?:that )?you are human|request rejected|service unavailable|security check|captcha/i.test(product.title || '')) {
    return { product: {} };
  }
  return { product, imageUrl: selectedImage };
}

async function renderedProduct(url: URL) {
  if (process.env.PLAYWRIGHT_RENDER_URL) return playwrightProduct(url);
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !token) return undefined;
  if (!/^[a-f0-9]{32}$/i.test(account)) throw new Error('Browser rendering account is not configured correctly.');
  await assertPublicUrl(url.toString());
  const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/browser-run/content`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: url.toString(), gotoOptions: { waitUntil: 'networkidle2', timeout: 20000 } }),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error('Browser rendering could not load this product.');
  // Bound the response before JSON decoding; rendered pages can be large.
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Browser rendering returned an empty page.');
  const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_HTML_BYTES * 3) throw new Error('Rendered product page is too large.');
      chunks.push(value);
    }
  } finally { await reader.cancel(); }
  const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (payload.success === false || typeof payload.result !== 'string') throw new Error('Browser rendering did not return product HTML.');
  return parseProduct(payload.result, url);
}

async function playwrightProduct(url: URL) {
  const endpoint = new URL(process.env.PLAYWRIGHT_RENDER_URL!);
  const localDevelopment = !process.env.VERCEL && ['localhost', '127.0.0.1'].includes(endpoint.hostname);
  if ((endpoint.protocol !== 'https:' && !(localDevelopment && endpoint.protocol === 'http:')) || endpoint.username || endpoint.password) {
    throw new Error('Renderer endpoint must use HTTPS.');
  }
  const token = process.env.PLAYWRIGHT_RENDER_TOKEN;
  if (!token) throw new Error('Renderer token is missing.');
  const response = await fetch(endpoint, {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ url: url.toString() }), signal: AbortSignal.timeout(35000),
  });
  if (!response.ok) throw new Error('Browser renderer is unavailable or could not open this store.');
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Renderer returned no content.');
  const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_HTML_BYTES * 3) throw new Error('Rendered page exceeds the size limit.');
      chunks.push(value);
    }
  } finally { await reader.cancel(); }
  const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (typeof payload.html !== 'string' || Buffer.byteLength(payload.html) > MAX_HTML_BYTES) throw new Error('Renderer returned invalid HTML.');
  const base = await assertPublicUrl(payload.url || url.toString());
  const parsed = parseProduct(payload.html, base);
  // When a page has no image metadata, offer its largest visible garment photo.
  // Error/challenge pages have an empty product and cannot supply candidates.
  if (!parsed.imageUrl && parsed.product.title && Array.isArray(payload.images)) {
    const candidate = imageUrl(payload.images.find((value: unknown) => typeof value === 'string'), base);
    if (candidate) { parsed.imageUrl = candidate; parsed.product.imageUrl = candidate; }
  }
  return parsed;
}

async function loadProduct(url: URL) {
  let basic: ReturnType<typeof parseProduct> | undefined;
  try {
    const page = await fetchPublic(url, 'text/html,application/xhtml+xml;q=0.9', MAX_HTML_BYTES);
    const header = page.response.headers['content-type'];
    const contentType = (Array.isArray(header) ? header[0] : header) || '';
    if (/text\/html|application\/xhtml\+xml/i.test(contentType)) basic = parseProduct(new TextDecoder().decode(page.bytes), page.url);
  } catch { /* Try the rendered page below, preserving the manual fallback. */ }
  if (basic?.imageUrl) return basic;
  try {
    const rendered = await renderedProduct(url);
    if (rendered) {
      const product = { ...basic?.product };
      for (const [key, value] of Object.entries(rendered.product)) if (value) (product as any)[key] = value;
      return { product, imageUrl: rendered.imageUrl || basic?.imageUrl };
    }
  } catch { /* A blocked page or unavailable renderer must not lose basic metadata. */ }
  if (basic?.product.title || basic?.product.price) return basic;
  throw new Error('Product details were unavailable.');
}

async function readBody(req: IncomingMessage & { body?: unknown }) {
  if (req.body && typeof req.body === 'object') return req.body as any;
  const chunks: Buffer[] = [];
  for await (const chunk of req) { chunks.push(Buffer.from(chunk)); if (chunks.reduce((n, b) => n + b.length, 0) > 12000) throw new Error('Request is too large.'); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export default async function productPreview(req: IncomingMessage & { body?: unknown }, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; res.end(JSON.stringify({ error: 'Use POST.' })); return; }
  let checkedUrl: URL | undefined;
  try {
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try { originHost = new URL(origin).host; } catch { throw new Error('Request origin is not allowed.'); }
      if (!req.headers.host || originHost !== req.headers.host) throw new Error('Request origin is not allowed.');
    }
    const body = await readBody(req);
    if (typeof body?.url !== 'string' || body.url.length > 2048) throw new Error('Enter a product URL under 2,048 characters.');
    const start = await assertPublicUrl(body.url);
    checkedUrl = start;
    const parsed = await loadProduct(start);
    if (!parsed.product.title && !parsed.product.imageUrl && !parsed.product.price) throw new Error('No product details were exposed by this store. Add the item manually.');
    if (parsed.imageUrl) {
      try {
        const image = await fetchPublic(new URL(parsed.imageUrl), 'image/avif,image/webp,image/*;q=0.8', MAX_IMAGE_BYTES);
        const imageHeader = image.response.headers['content-type'];
        const type = (Array.isArray(imageHeader) ? imageHeader[0] : imageHeader) || '';
        if (/^image\/(jpeg|png|webp|gif|avif)$/i.test(type.split(';')[0].trim()) && image.bytes.byteLength <= MAX_IMAGE_BYTES) {
          parsed.product.imageDataUrl = `data:${type.split(';')[0]};base64,${Buffer.from(image.bytes).toString('base64')}`;
        }
      } catch { /* metadata can still be used if the image host blocks a safe fetch */ }
    }
    res.statusCode = 200;
    res.end(JSON.stringify({ product: parsed.product, source: start.hostname }));
  } catch (error) {
    if (checkedUrl) {
      const product = productFromUrl(checkedUrl);
      if (product.title) {
        res.statusCode = 200;
        res.end(JSON.stringify({ product, source: checkedUrl.hostname, warning: 'The store did not return product details. I filled the name and likely category from the URL.' }));
        return;
      }
    }
    res.statusCode = 422;
    res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Could not preview this product.' }));
  }
}
