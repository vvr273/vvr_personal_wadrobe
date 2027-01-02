import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

// Fresh browser contexts and an isolated localhost origin: never personal storage.
const port = 4179;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
let browser;
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Preview did not start')), 15000);
    server.stdout.on('data', chunk => { if (chunk.toString().includes(String(port))) { clearTimeout(timer); resolve(); } });
    server.once('exit', code => { clearTimeout(timer); reject(Error(`Preview exited ${code}`)); });
    server.stderr.on('data', chunk => process.stderr.write(chunk));
  });
  browser = await chromium.launch({ headless: true, chromiumSandbox: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
  for (const width of [360, 390, 430]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Kolkata' });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.clock.setFixedTime(new Date('2027-01-16T12:00:00+05:30'));
    await page.goto(`http://127.0.0.1:${port}/#/expenses`);
    await page.getByRole('heading', { name: 'No category spending' }).waitFor();
    assert.equal(await page.locator('#expense-custom-range').count(), 0);
    assert.match(await page.locator('.expense-charts').textContent(), /0 categories/);
    assert.match(await page.locator('.expense-comparison').textContent(), /No records for last month/);
    const fit = async () => {
      const overflow = await page.evaluate(() => {
        const content = document.querySelector('.expense-content');
        return document.documentElement.scrollWidth > innerWidth || content.scrollWidth > content.clientWidth + 1;
      });
      assert.equal(overflow, false, `horizontal overflow at ${width}px`);
      const content = await page.locator('.expense-content').boundingBox();
      const nav = await page.locator('.expense-bottom-nav').boundingBox();
      assert.ok(content.y + content.height <= nav.y + 1, 'nav must reserve content space');
      for (const box of await page.locator('.expense-app button:visible, .expense-app summary:visible').evaluateAll(nodes => nodes.map(node => ({ h: node.getBoundingClientRect().height, w: node.getBoundingClientRect().width, text: node.textContent })))) {
        assert.ok(box.h >= 44 && box.w >= 44, `small touch target ${JSON.stringify(box)}`);
      }
    };
    await fit();
    const seed = (id, day, amountPaise, category, account = 'kotak', paymentApp = 'gpay', paidFor = id) => ({ id: `expense:${id}`, kind: 'expense', amountPaise, occurredAt: `${day}T05:00:00.000Z`, category, account, paymentApp, paidFor, paidTo: '', place: '', notes: '', createdAt: '2027-01-16T05:00:00.000Z', updatedAt: '2027-01-16T05:00:00.000Z' });
    const put = records => page.evaluate(records => new Promise((resolve, reject) => {
      const r = indexedDB.open('vvr-personal-app', 1);
      r.onsuccess = () => { const db = r.result; const tx = db.transaction('records', 'readwrite'); records.forEach(record => tx.objectStore('records').put(record)); tx.oncomplete = () => { db.close(); dispatchEvent(new Event('vvr-data-changed')); resolve(); }; tx.onerror = () => reject(tx.error); };
    }), records);
    await put([
      seed('lunch', '2027-01-15', 10000, 'Food & Drinks'),
      seed('grocery', '2027-01-16', 30000, 'Groceries', 'savings', 'cash'),
      seed('last-food', '2026-12-15', 20000, 'Food & Drinks'),
      seed('last-grocery', '2026-12-16', 10000, 'Groceries', 'savings', 'cash'),
      seed('future', '2027-01-30', 50000, 'Other'),
    ]);
    await page.waitForFunction(() => document.querySelector('.expense-total-amount')?.textContent === '₹900');
    assert.match(await page.locator('.expense-stats').textContent(), /Daily average₹2516 calendar days/);
    assert.match(await page.locator('.expense-comparison').textContent(), /\+33.3%₹400 vs ₹300/);
    const chart = await page.locator('.expense-charts').boundingBox();
    assert.ok(chart.y < 600, `first chart too low at ${width}px: ${chart.y}`);
    await fit();
    await page.screenshot({ path: `/tmp/vvr-expenses-review-${width}.png` });
    await page.getByText('Average calculation', { exact: true }).click();
    assert.match(await page.locator('.expense-average-explanation').textContent(), /₹400 ÷ 16 calendar days.*Future-dated entries are excluded/);
    assert.equal(await page.locator('.expense-insights li').count(), 2);
    await page.getByText('View chart values', { exact: true }).click();
    assert.equal(await page.locator('.expense-chart-data dl>div').count(), 31);
    await page.getByRole('button', { name: 'Kotak', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.expense-comparison')?.textContent.includes('−50.0%'));
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByRole('button', { name: /^View Groceries transactions/ }).click();
    await page.getByLabel('Filter by payment method').selectOption('cash');
    await page.getByRole('button', { name: 'Savings', exact: true }).click();
    await page.getByLabel('Search expenses').fill('grocery');
    assert.equal(await page.locator('.expense-row').count(), 1);
    await page.getByRole('button', { name: 'Back to overview', exact: true }).click();
    await page.getByRole('button', { name: 'All', exact: true }).click();
    // One extreme valid record with a long unbroken description exercises wrapping.
    await put([seed('large', '2027-01-16', 999999999999, 'Travel', 'kotak', '', 'LongDescription'.repeat(35))]);
    await page.waitForFunction(() => document.querySelector('.expense-total-amount')?.textContent === '₹10,00,00,00,899.99');
    await fit();
    await page.getByRole('button', { name: 'Transactions', exact: true }).click();
    await page.getByLabel('Filter by payment method').selectOption('');
    assert.equal(await page.locator('.expense-row').count(), 1);
    await fit();
    await page.locator('.expense-row').click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click(); // dismiss native confirm by default
    assert.equal(await page.getByRole('dialog').count(), 1, 'cancel deletion keeps record/details');
    await page.getByRole('button', { name: 'Close details' }).click();
    await page.getByRole('button', { name: 'Add Expense', exact: true }).click();
    assert.equal(await page.locator('.expense-form details').getAttribute('open'), null);
    assert.equal(await page.locator('#expense-amount').evaluate(node => node === document.activeElement), true);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#expense-date').evaluate(node => node === document.activeElement), true);
    // A reduced visual viewport approximates space consumed by a keyboard, not its actual IME.
    await page.setViewportSize({ width, height: 500 });
    await page.getByText('More details', { exact: true }).click();
    await page.locator('#expense-notes').fill('Keyboard scrolling check');
    const save = page.getByRole('button', { name: 'Save expense', exact: true });
    await save.scrollIntoViewIfNeeded(); await save.focus();
    assert.equal(await save.evaluate(node => node === document.activeElement), true);
    const saveBox = await save.boundingBox(); const navBox = await page.locator('.expense-bottom-nav').boundingBox();
    assert.ok(saveBox.y >= 0 && saveBox.y + saveBox.height <= navBox.y + 1, 'save reachable above navigation');
    await fit();
    await context.close();
  }
  console.log('PASS: 360/390/430px layouts, >=44px targets, compact chart position, empty/plural labels, average/comparison/facts, chart values, combined payment filtering, long descriptions/large amounts, deletion cancellation, focus and reduced-viewport Save reachability.');
} finally { await browser?.close(); server.kill(); }
