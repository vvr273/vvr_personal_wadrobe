# Personal Clothing Website — Plan

## January 2027 product extension

The overall product is **vvr personal app**. Clothing features become the **vvr Wardrobe** module; **vvr Expense Tracker** is a second module selected from the app home. Existing Wardrobe data and workflows must be preserved. Expense tracking is offline, manual, and login-free, with shared full-app backup controls. Cloud synchronization and bank/payment access are outside the current release. See the updated SRS and UI/UX documents for the Expense Tracker scope.

## Expense Tracker browser-review milestones

1. Inspect the current module and requirements; retain Wardrobe and personal IndexedDB records.
2. Compact the header/date controls and summary, retain one-tap account filters, and keep optional fields collapsed.
3. Add defined daily averages, same-elapsed-days month comparison, factual insights, payment-method filters, and date-grouped transactions.
4. Verify isolated production PWA CRUD offline, compatible backups, failure recovery, monetary precision, combined filters, mobile sizes/focus/scrolling, and build/type checks. Document physical-device limitations. Keep all work on the feature branch without pushing, merging, or deploying.

## Goal

Create a private personal website where I can learn about clothing, track my progress, and save clothing items I may want to buy.

The website must be **offline-first** and installable in Chrome. Core personal information and guidance must remain available without an internet connection.

## Offline-first and Chrome installation

The website should be built as a **Progressive Web App (PWA)**. The user can install it from Chrome and open it like an app.

### What must work offline

- The complete Guidance section.
- All saved guidance statuses.
- Personal measurements.
- Saved wishlist cards.
- Product photos already saved on the device.
- Wishlist notes, categories, prices, and statuses.
- Comparison of already saved wishlist items.
- Adding or editing guidance topics.
- Adding or editing wishlist items.
- Changing statuses and notes.

### What may not work offline

- Opening an external product link.
- Loading a product page that was not previously saved.
- Automatically collecting a new product photo, title, or price from an online store.
- Checking current prices or stock.

When offline, these actions should be disabled or clearly labelled **Requires internet**. The app must not stay stuck loading.

### Offline user experience

- Show an Offline indicator at the top of the app.
- Open the Guidance tab normally and completely.
- Show all previously saved wishlist items, even if their links cannot open.
- Show saved product photos from local storage.
- For unavailable actions, show a short message such as: “Internet is required for this.”
- Never delete or hide saved information because the internet is unavailable.

### When internet returns

The app should automatically sync changes made offline.

The sync system must:

- Detect when the connection returns.
- Upload new or edited guidance topics.
- Upload measurement changes.
- Upload new wishlist items, notes, photos, and status changes.
- Download changes made on another device.
- Show a syncing indicator.
- Show “Synced” after successful synchronization.
- Keep offline changes safe if syncing fails and retry later.

If the same item was changed offline on two devices, the app should show a conflict and ask the user which version to keep rather than silently deleting information.

### Local storage and sync design

- Store the app shell and guidance content in the browser cache so the app opens offline.
- Store measurements, statuses, notes, and wishlist records in local browser storage.
- Store already saved product images for offline viewing.
- Keep a small pending-sync queue for changes made without internet.
- Use a secure cloud database for synchronization when internet is available.
- Do not store payment information.

### Installation requirements

The app should include:

- A Chrome-installable app manifest.
- An app name and icon.
- A service worker for caching and offline loading.
- An install button or clear “Install app” instruction.
- Responsive design for desktop and phone screens.

The first launch should cache the complete Guidance section so it remains available even if the user loses internet immediately afterward.

## Main sections

### 1. Guidance

This section stores easy-to-understand clothing knowledge:

- How to measure the body.
- How to choose sizes online and offline.
- Types of men’s clothing.
- Basic versus fashionable clothes.
- Office outfit guidance.
- Casual outfit guidance.
- Trip outfit guidance.
- Colour matching.
- Fit checks.
- Shopping rules and mistakes to avoid.

Each guidance topic should have a status:

- Not started
- Learning
- Understood
- Need practice
- Completed

The user should be able to edit or add guidance topics later.

### 2. Wishlist

The Wishlist stores clothing items found on e-commerce websites or elsewhere.

Each saved item should contain:

- Product photo.
- Product name.
- Product link.
- Brand.
- Category: polo, T-shirt, shirt, jeans, chinos, trousers, sweatshirt, shoes, etc.
- Colour.
- Price when saved.
- Current price, if updated later.
- Size being considered.
- Store or website name.
- Notes: why I like it, what to wear it with, and concerns.
- Status: considering, compare, shortlisted, bought, rejected, or returned.
- Date added.

## Saving a wishlist item

### First version

The user clicks **Add to Wishlist** and enters:

1. Product link.
2. Product name.
3. Photo upload or product image URL.
4. Category.
5. Price.
6. Notes.

The website saves the item as a card with the photo and link.

### Later automatic version

The user pastes a product link. The website tries to automatically collect:

- Product title.
- Main product image.
- Brand.
- Price.
- Store name.

The user must be able to edit the collected information because some websites block automatic access or provide incomplete data. If automatic image collection fails, the website should show an upload button.

## Wishlist card design

Each card should show:

- Large product image.
- Product name.
- Brand and category.
- Price.
- Status badge.
- Buttons: Open link, Edit, Change status, Delete.

The user should be able to filter by:

- Category.
- Brand.
- Colour.
- Status.
- Price range.

The user should be able to sort by newest, lowest price, highest price, and shortlisted items.

## Comparison feature

The user can select two or more wishlist items and compare:

- Price.
- Brand.
- Colour.
- Material.
- Fit.
- Rating.
- Return policy.
- Personal notes.

The comparison page should end with a simple decision field:

- Best for office
- Best value
- Best-looking
- Best for travel
- Do not buy

## Personal profile and measurements

The website should have a private profile section containing:

- Chest measurement.
- Waist measurement.
- Shoulder measurement.
- Hip measurement.
- Inseam measurement.
- Height.
- Weight.
- Usual comfortable sizes by brand.

This information should help the user compare a product’s size chart with their own measurements.

## Recommended first version

Build only these features first:

1. Private home page.
2. Guidance tab with editable topics and statuses.
3. Wishlist tab.
4. Add item manually with link, photo, price, category, and notes.
5. Product cards.
6. Filters and status changes.
7. Comparison of selected items.
8. Measurement profile.

Do not begin with automatic scraping, accounts, price tracking, or mobile apps. Those can be added after the basic website is useful and reliable.

## Later features

- Automatic product information and image collection from pasted links.
- Price-change tracking.
- Reminders when an item goes on sale.
- Size-chart comparison.
- Outfit builder using saved wishlist items.
- “What can I wear this with?” suggestions.
- Purchased wardrobe section.
- Wash and care instructions.
- Export wishlist to PDF or spreadsheet.
- Sign-in and cloud sync across devices.

## Privacy and safety

- Keep the website private by default.
- Do not store payment details.
- Store product links and images only.
- Make deletion easy.
- Show a clear notice if automatic product information cannot be collected accurately.

## First build milestone

The first usable version is complete when the user can:

1. Open the website.
2. Read guidance topics.
3. Mark a topic as understood or needing practice.
4. Paste a product link.
5. Add or upload a product photo.
6. Save the item to the Wishlist.
7. Change its status.
8. Filter saved items.
9. Compare shortlisted items.

## Hosting plan

### Recommended architecture

Use three parts:

1. **Frontend hosting:** Vercel or another HTTPS static/web-app host. This serves the installed PWA, Guidance interface, Wishlist interface, and service worker.
2. **Cloud data and image storage:** Supabase. Use its database for measurements, guidance, wishlist records, statuses, and notes. Use its Storage service for saved product photos.
3. **Offline device storage:** The browser stores the app shell and local copies of the user’s data. This allows the Guidance tab and saved wishlist to work without internet.

Vercel is convenient for automatic deployments from a code repository. GitHub Pages can host static files, but it is not the preferred choice for this private app because the site is publicly accessible in many GitHub Pages configurations and it does not provide the database, image storage, or sync layer by itself.

### Hosting flow

1. The user opens the secure website once while online.
2. Chrome downloads the app shell, Guidance content, and offline code.
3. The user installs the website as a Chrome app.
4. Guidance, measurements, and saved wishlist data work from local storage when offline.
5. When online, the app syncs changes with the cloud database and photo storage.
6. A later deployment updates the app shell without deleting personal data.

### Privacy requirements

- Require a private login before loading personal data from the cloud.
- Use per-user database permissions so one user cannot read another user’s records.
- Keep product links and personal measurements private.
- Do not store payment details.
- Use HTTPS only.
- Provide export and delete controls.

### Recommended development stages

#### Stage 1 — Local prototype

Build and test the Guidance tab, measurements, Wishlist, photos, offline mode, and status changes on one device. No cloud account is required yet.

#### Stage 2 — Deploy the PWA

Publish the frontend to Vercel and install it in Chrome. Confirm that Guidance and saved data still work after turning off the internet.

#### Stage 3 — Add cloud sync

Connect Supabase authentication, database, photo storage, and the pending-sync queue. Test offline edits, reconnection, and conflict handling.

#### Stage 4 — Add automatic product details

Add link-based product title, image, brand, and price collection only after the offline and sync features are reliable.

