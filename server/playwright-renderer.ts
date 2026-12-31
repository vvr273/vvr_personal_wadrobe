import { chromium } from 'playwright';
import { assertPublicUrl, fetchBrowserResource } from './safe-fetch.ts';

export async function renderProductPage(rawUrl: string) {
  const url = await assertPublicUrl(rawUrl);
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    chromiumSandbox: true,
    timeout: 15000,
    // Browser network reads go through the pinned-DNS transport below.
    args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--disable-background-networking'],
  });
  const lifetime = setTimeout(() => { void browser.close(); }, 30000);
  try {
    const context = await browser.newContext({
      serviceWorkers: 'block', acceptDownloads: false,
    });
    let requestCount = 0; let totalBytes = 0;
    await context.routeWebSocket('**/*', socket => socket.close());
    await context.route('**/*', async route => {
      const request = route.request();
      if (++requestCount > 60 || request.method() !== 'GET' || totalBytes > 15_000_000 ||
          ['media', 'font', 'image'].includes(request.resourceType())) {
        await route.abort(); return;
      }
      try {
        const response = await fetchBrowserResource(request.url(), request.headers().accept || '*/*', 3_000_000, request.headers()['user-agent'] || 'vvr-personal-app product preview');
        totalBytes += response.bytes.byteLength;
        const headers: Record<string, string> = {};
        for (const key of ['content-type', 'content-encoding', 'location', 'access-control-allow-origin']) {
          const value = response.headers[key];
          if (value) headers[key] = Array.isArray(value) ? value[0] : value;
        }
        await route.fulfill({ status: response.status, headers, body: Buffer.from(response.bytes) });
      } catch { await route.abort().catch(() => {}); }
    });
    const page = await context.newPage();
    page.on('popup', popup => { void popup.close(); });
    await page.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 20000 });
    // Give client-side product metadata a bounded opportunity to appear.
    await page.waitForFunction(() => !!document.querySelector('meta[property="og:image"], script[type="application/ld+json"], [itemprop="image"]'), undefined, { timeout: 4000 }).catch(() => {});
    await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
    const finalUrl = await assertPublicUrl(page.url());
    const html = await page.content();
    if (Buffer.byteLength(html) > 2_000_000) throw new Error('Rendered page is too large.');
    const images = await page.locator('img').evaluateAll(nodes => nodes.map(node => {
      const img = node as HTMLImageElement;
      const rect = img.getBoundingClientRect();
      return { url: img.currentSrc || img.src || img.dataset.src, alt: img.alt, area: rect.width * rect.height, width: rect.width, height: rect.height };
    }).filter(img => img.width >= 150 && img.height >= 150 && !/logo|icon|banner|payment/i.test(img.alt))
      .sort((a, b) => b.area - a.area).slice(0, 3).map(img => img.url).filter(Boolean));
    return { html, url: finalUrl.toString(), images };
  } finally {
    clearTimeout(lifetime);
    await browser.close();
  }
}
