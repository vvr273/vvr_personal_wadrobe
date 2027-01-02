# vvr personal app

A private, device-local PWA with two modules: **vvr Wardrobe** and **vvr Expense Tracker**, for Chrome on Android and desktop.

## Expense Tracker

Choose Expense Tracker from the app home. Add positive INR expenses with date/time, Kotak or Savings account, optional paid-for, and category. More details starts collapsed and contains paid-for, payment app, paid-to, place, and notes. The last saved account and payment app are remembered. Overview and Transactions share month/custom date and account filters; category rows open matching transactions. Transactions combine search/category/payment-method filters with date/account filters and group entries by date. Every expense can be viewed, edited, or deleted with confirmation.

Overview includes daily average, a comparison with the same elapsed days last month, and factual spending insights. Average uses every elapsed calendar day in the selected period (including zero-spend days), excludes future days, and exposes the calculation. Comparison uses equally long day 1–N windows, capped to the shorter previous month, and clearly reports missing records. Total recorded spending and charts still cover the complete selected range.

Money is stored as integer paise in distinct expense records in the existing IndexedDB database. Charts and all expense operations work offline after the first successful PWA cache installation. No bank/payment access, login, automatic sample data, or cloud synchronization is added. Data remains per browser/device.

Backup controls are available from the module chooser, Expense Tracker header, and Wardrobe settings. JSON backups include both modules and preferences. Import validates records and merges by ID: matching IDs are updated; unrelated records are retained. Older Wardrobe-only backups cannot erase current expenses. Keep exported backups outside the browser to protect against cleared device storage.

The Soft Modern implementation follows the written lavender/violet, rounded-card, mobile-first specification. The referenced `docs/prototypes/expense-three-prototypes.html` was absent from this checkout; exact visual comparison is pending that source file.

## Verification

Run `npm run typecheck`, `npm run build`, and `npm test` for TypeScript/build checks and monetary, date, backup, and IndexedDB tests. `fake-indexeddb` is a development-only test dependency.

`npm run test:browser` builds and serves an isolated production previews on ports 4178 and 4179, then exercises 360/390/430px mobile and desktop layouts, input validation, editing/persistence, combined filters, service-worker offline launch/CRUD, full backup round trip, legacy import, storage failure recovery, and existing Wardrobe data. Review checks also cover average/comparison calculations, chart-value alternatives, 44px targets, long descriptions/large amounts, focus, and Save reachability in a reduced-height viewport. Install Playwright's browser with `npm run renderer:install` first. On hosts where the bundled browser's sandbox cannot start, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to an installed sandbox-compatible Chrome executable. The test uses a temporary browser profile and does not access personal browser records. Screenshots are written to `/tmp/vvr-expenses-mobile.png` and `/tmp/vvr-expenses-desktop.png`, plus `/tmp/vvr-expenses-review-{360,390,430}.png`. Physical Android keyboard and install behavior still requires a device check.

## Run locally

Use Node.js `v24.22.3` for Mindlap local development:

```sh
source /home/think41/.nvm/nvm.sh
nvm use 24.22.3
node --version
npm install
npm run dev
```

Open the local URL printed by Vite. For Chrome installation, deploy behind HTTPS or use localhost.

## Prototype scope

- Guidance lessons and personal topics with saved progress.
- Measurements and sizing notes.
- Wishlist items, local photo uploads, filters, and comparison.
- Best-effort product detail import from a pasted clothing-store link.
- Outfit Builder and Purchased Wardrobe.
- IndexedDB storage, offline app shell, and JSON export/import.

Personal records and photos stay in this browser on this device. There is no login or cloud sync in this prototype. Keep an exported backup if the data matters; clearing browser data can remove local records.

The link importer reads public product metadata (including JSON-LD Product and Open Graph fields) through `/api/product-preview`. Stores can omit fields or block automated requests, so imported values must be reviewed and manual entry remains available. The endpoint does not use store cookies or bypass access controls. If the product image can be fetched safely and is small enough, it is saved with the item for offline viewing.

## Optional browser rendering for product images

If the normal page fetch fails or contains no image metadata, the importer can ask Cloudflare Browser Run to render the page and parse its HTML after JavaScript runs. This requires a Cloudflare account with Browser Run enabled and a server API token with Browser Run Edit permission scoped to that account.

Copy `.env.example` to `.env.local` and set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, then restart the dev server. Configure the same secrets in the production server environment when deployed. These secrets are never included in the client bundle; do not use a `VITE_` prefix. Browser Run may incur charges according to your Cloudflare plan.

The browser service receives the submitted product URL. Browser rendering does not guarantee access to every store. Failed rendering preserves basic metadata or URL-derived suggestions. Images successfully downloaded by the server are stored locally with the saved record, so they can be viewed offline. Manual photo upload remains available when an image host refuses the download or the file exceeds the size limit.

This API is a Node server function (and Vite development middleware); static hosting alone will not run it. Cloudflare-only hosting requires adapting this server handler to a Worker. Before exposing the importer publicly, apply authentication/access protection and rate limits at the hosting layer.

## Vercel deployment

Import this repository with the Vite preset, or run `npx vercel` from the repository. `vercel.json` sets the build, output directory, and importer duration. Node 24 is selected through `package.json`. The `api/product-preview.ts` handler deploys as a Node function alongside the static app.

Start with a protected preview and verify `/api/product-preview` with a product link. To keep the app private, configure Deployment Protection to cover all deployments before promoting it. Cloudflare environment variables are optional; without them, only normal HTML metadata extraction and URL-derived fallback are used. Deploying to Vercel alone does not enable browser rendering.

## Playwright alternative

A separate service in `server/renderer-service.ts` runs Chromium through Playwright. The Vercel importer calls it when the normal page fetch has no image. When `PLAYWRIGHT_RENDER_URL` is set, this service is used instead of Cloudflare. No Cloudflare account is needed for this path.

For local use:

1. Activate Node 24.22.3 as above and run `npm run renderer:install`.
2. Add `PLAYWRIGHT_RENDER_URL=http://127.0.0.1:3001/render` and a random `PLAYWRIGHT_RENDER_TOKEN` of at least 32 characters to `.env.local`.
3. Run `npm run renderer:start` in one terminal and restart `npm run dev` in another. Use the same token for both processes.

Chromium sandboxing stays enabled. The host must support it. If a downloaded browser is blocked by local sandbox policy, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can point to an installed, sandbox-compatible Chrome executable. The renderer does not disable sandboxing or change the host security policy.

For hosting, `Dockerfile.renderer` installs Node 24.22.3 and the matching Playwright browser, then runs as a non-root user. `render.yaml` provides a Render Free service definition with a generated secret. Browser operation on that host, including its sandbox support and memory limits, must be verified after deployment. The service exposes only `/health` and an authenticated `/render`; it does not expose browser remote-control ports. One request runs at a time. Pages and subresources use a transport that checks public DNS addresses and pins the connection to a validated IP; private targets, write requests, WebSockets, service workers, media, and font downloads are blocked. Only read-only product rendering is supported, so stores that depend on cookies or write requests may not load completely.

Set `PLAYWRIGHT_RENDER_URL=https://YOUR-RENDERER-HOST/render` and the matching `PLAYWRIGHT_RENDER_TOKEN` in the Vercel server environment, then redeploy. Leave Cloudflare variables empty if you do not want to use Cloudflare. Keep the renderer token private and out of `VITE_` variables. The renderer stores no personal records. The downloaded product image still returns to the app for storage on the user's device.

A free Render service sleeps when idle, so its first request may exceed the importer's timeout. Open the renderer's `/health` URL to wake it and retry the import. For only a few daily imports, Cloudflare's browser allowance is usually the simpler operational choice, but neither backend guarantees that a store will accept automated requests.
