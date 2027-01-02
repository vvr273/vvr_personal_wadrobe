# Expense Tracker implementation

Branch: `feature/expense-tracker`. No deployment, merge, or push is authorized.

## Milestones

1. Inspect existing documents/code; record the Soft Modern requirements; add a module chooser while retaining Wardrobe.
2. Add typed expense data, paise/date validation, atomic expense/preference saves, local persistence errors, and compatible backups.
3. Implement quick add/edit/delete, account/date/category/search filters, category drill-down, summary metrics, and charts.
4. Verify monetary/date calculations, legacy backups, IndexedDB persistence/failure behavior, mobile layout, offline reload, and Wardrobe regression. Run typecheck/build and relevant tests.

## Affected areas

- `src/main.tsx`, new module chooser, and a small return-to-apps control in `src/App.tsx`.
- `src/features/expenses/`: model, selectors, form, dashboard, transactions, and scoped styling.
- `src/data.ts`, `src/storage.ts`, and shared JSON backup utilities/controls.
- Product requirements/design, README, manifest metadata, service worker precaching, and focused tests.

## Inspection findings

- React/TypeScript/Vite with lucide icons, no routing or chart library required.
- IndexedDB version 1 has one key-path store named `records`. Distinct `expense` and `expense-preferences` kinds can extend it without migrating or clearing Wardrobe records.
- Existing restore replaces all data after minimal validation. Change shared restore to an atomic merge by ID so old backups cannot delete expenses or unrelated clothing records.
- Existing app text says Saved on this device; retain truthful local/offline states.
- Preserve the pre-existing untracked product reference under `docs/prototypes/`.
- The specified `docs/prototypes/expense-three-prototypes.html` was not present, including after rechecking the supplied `docs/prototypes/` directory. Exact prototype comparison is pending; the written Soft Modern specification is available.

## Implemented

- App/module chooser, isolated Expense Tracker styling, and return-to-apps navigation for Wardrobe.
- Overview, quick entry/editing, detail dialog, confirmed deletion, all required categories/accounts, optional supplementary fields, and last-used preferences.
- Integer-paise calculations, inclusive local-calendar date filters, account/category/payment-method/text filtering, date-grouped transactions, category drill-down and return navigation, donut totals/percentages, and a spending trend with accessible values. Long custom ranges aggregate into at most 62 buckets.
- Atomic writes and backup merges. Imported matching IDs replace those records; unrelated records remain. Cross-module ID collisions and malformed expense backups are rejected. Explicit Delete all data still affects both modules after confirmation.
- Same-origin service-worker assets include both modules. Navigation and content have separate layout space; hashed asset cache matching tolerates Origin-header differences during offline module loading.

## Browser-review refinement milestones (completed)

1. Inspect the existing implementation and written requirements; preserve confirmed entry/persistence and Wardrobe behavior.
2. Compact mobile branding and date controls; enlarge the total, retain All/Kotak/Savings buttons, collapse all optional fields under More details, and keep navigation in its own safe-area-aware row.
3. Add daily-average spending, comparable elapsed-day month windows, recorded spending facts, payment-method filtering, date headings/totals, and correct singular/plural labels.
4. Extend isolated unit/production-browser verification and update the product/design documentation.

### Calculation decisions

- Average divides recorded spending through the selected end or today (whichever is earlier) by every calendar day since the selected start, inclusive. Zero-spend days count. Past months use their full length; future-only ranges show no average. Future-dated days are excluded. Only the displayed result is rounded to paise.
- Current-month comparison uses the same day 1–N window in both months and respects the account filter. N is today's day capped to the previous month's length, including leap years. Missing records are reported, not assumed to mean zero actual spending. Comparison is omitted for custom ranges/past months.
- Facts describe the top recorded category and highest recorded date within the selected period. No budget judgement or banking inference is introduced.

## Verification evidence

- `npm test`: 21 passing checks, including paise precision, local midnight/month boundaries, leap-month trends/comparison windows, elapsed-day averages, independent/combined payment filtering, date grouping, plural labels, category totals, legacy/full backups, a v1 Wardrobe database, cross-module collisions, and rollback under simulated quota/serialization failures.
- `npm run typecheck` and `npm run build`: pass.
- `npm run test:browser` with sandbox-enabled installed Chrome: both suites pass against the production build. Isolated contexts use 360/390/430px mobile and 1280px desktop widths; no personal profile/storage is accessed.
- Browser coverage: required/zero/negative/excess-decimal amounts and valid paise; required account; remembered account/payment app; edited amount/date/payment app/optional fields surviving refresh; date/category/account/payment/search filtering; chart drill-down and return; date headings; correct average/comparison/facts and accessible trend values; empty states; deletion cancellation and acceptance.
- Production service worker: offline launch and create/edit/delete pass. Full JSON export/restore into cleared isolated test storage matches every record, including Wardrobe and preferences. Legacy Wardrobe-only import keeps expenses. Simulated quota failures show an error and preserve unsaved input. Existing Wardrobe item remains usable afterward.
- Layout coverage: no document/content horizontal overflow at all three mobile widths, visible control targets at least 44×44px, very large valid amounts and long unbroken descriptions, separated navigation/content bounds, autofocus/Tab focus, collapsed optional fields, and Save scrolling/focus above navigation in a 500px-high viewport. First chart starts around y=505 at 390×844 with the default month controls and comparison.
- Screenshots: `/tmp/vvr-expenses-review-360.png`, `/tmp/vvr-expenses-review-390.png`, `/tmp/vvr-expenses-review-430.png`, plus existing mobile/custom-range and desktop screenshots.
- `git diff --check`: clean.

## Limitations / follow-up

- Exact matching to the third HTML prototype is unverified because the requested file is absent. No substitute prototype file was fabricated.
- Browser checks emulate Android-sized Chrome; a physical Android keyboard/IME, installation, and device-specific safe-area interaction still needs a device check. The reduced-height viewport test verifies layout reachability, not actual keyboard behavior.
- No cloud sync, bank/payment access, or automatic demo records. Local browser storage can be cleared, so user-managed export remains the recovery mechanism.
- Work remains on the feature branch and has not been deployed, merged, or pushed.
