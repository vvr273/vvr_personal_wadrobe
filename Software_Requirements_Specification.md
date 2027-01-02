# Software Requirements Specification

## January 2027 extension — personal app modules

The current release has two modules: **vvr Wardrobe** (all existing clothing features) and **vvr Expense Tracker**. A simple module chooser is the app entry screen. This extension takes precedence over earlier statements about mandatory cloud sync: both modules remain login-free, device-local, and offline-first, with no bank/payment integration or cloud synchronization.

Expense Tracker requirements:

- Overview, Add Expense, and Transactions navigation with large mobile touch targets.
- Month selector shown by default; compact calendar control reveals an inclusive custom range. All/Kotak/Savings stay visible as one-tap account filters; category-chart drill-down includes a return to Overview.
- Total recorded spending, transaction count, largest expense, category amounts/percentages, daily spending trend, and recent expenses derived from the same filtered records.
- Daily average = filtered recorded spending from the selected start through the earlier of the selected end or today, divided by all inclusive calendar days in that interval. Zero-spend days count. A past month uses the full month; the current month uses elapsed days including today. Future-dated days are excluded from this metric; a future-only range shows no average. Round only the displayed average to the nearest paise. The expandable calculation identifies its numerator and denominator.
- Current-month comparison uses days 1–N in both the current and previous calendar month, scoped to the selected account. N is today's day number capped to the previous month's length, so a shorter previous month has an equally long comparison window. Future days are excluded. No comparison is shown for past months or custom ranges. Missing records in either matching window are identified explicitly rather than treated as proof of zero spending.
- Factual insights identify the leading recorded category and highest recorded spending date in the selected period. Do not infer bank balances, budgets, or unrecorded activity.
- Transactions support date, account, category, payment method, and text filters together. Payment method includes Not recorded for entries without one; it is independent of the account. Group results under local-calendar date headings with daily totals, newest first.
- Positive INR amounts stored as safe integer paise; transaction date/time defaults to now and is editable.
- Required paid-from account: Kotak — Spending account or Other account — Savings. Optional paid-for text. Default category: Uncategorized.
- Optional paid-for, payment app (GPay, Kotak app, Other, Cash), paid-to, place, and notes are collapsed under More details on both creation and editing. Account and payment app are independent; remember the last successfully saved selections.
- Categories: Food & Drinks, Groceries, Transport, Clothing, Shopping, Bills, Health, Entertainment, Travel, Other, Uncategorized.
- Immediate local save with a short confirmation; edits and confirmed deletion; visible storage errors without clearing the form.
- Expense and expense-preference record kinds coexist with existing Wardrobe records in IndexedDB without changing their IDs or structure.
- Versioned JSON backups include both modules. Import merges validated records by ID, preserving unrelated existing records, including when restoring older Wardrobe-only backups. Explicit Delete all data remains a separate confirmed action.
- No automatic demo records. Empty charts and lists have clear empty states. Local data must never be labelled Synced.

## 1. Project overview

### Working name

Personal Clothing App

### Purpose

Create a private, clean, easy-to-use personal clothing companion app. It will teach the user about clothes, store personal measurements, save clothing items from shopping websites, and later help compare and organize clothing decisions.

## 2. Confirmed client requirements

The submitted questionnaire confirms:

- Preferred app name: **vvr personal app**
- Target devices: **Chrome on Android phone** and **Chrome on laptop/desktop**
- Offline use is required.
- All five major sections are wanted:
  - Guidance
  - Wishlist
  - Measurements
  - Outfit Builder
  - Purchased Wardrobe
- Wishlist data must include:
  - Link
  - Photo
  - Brand
  - Price
  - Size
  - Notes
  - Status
- The app must look clean, avoid clutter, store data clearly, switch tabs smoothly, and keep all agreed features functional.

## 3. Product goals

1. Help the user learn clothing basics without confusion.
2. Help the user choose correct sizes online and offline.
3. Store personal measurements for future shopping decisions.
4. Save and organize clothing products from shopping websites.
5. Make saved information available offline.
6. Synchronize offline changes when internet returns.
7. Provide a smooth and uncluttered experience.

## 4. Scope for Version 1

### 4.1 Guidance

The Guidance section shall contain clear lessons about:

- Clothing categories.
- Basic versus fashionable clothing.
- T-shirts, polos, shirts, sweatshirts, jackets, jeans, chinos, trousers, shorts, and shoes.
- How to measure the body.
- How to choose sizes online.
- How to choose sizes offline.
- Fit checks for each garment type.
- Office, friends, movies, visits, and trip outfit formulas.
- Colour coordination.
- Shopping decision rules.

Each lesson shall have a status:

- Not started
- Learning
- Understood
- Need practice
- Completed

The complete Guidance section must work without internet.

### 4.2 Measurements

The user shall be able to store and edit:

- Chest
- Waist
- Shoulder
- Hip/seat
- Inseam
- Height
- Weight
- Usual T-shirt size
- Usual trouser waist
- Brand-specific size notes

Measurements must be available offline and synchronized later.

### 4.3 Wishlist

The user shall be able to create a wishlist item with:

- Product link
- Product photo
- Product name
- Brand
- Category
- Colour
- Price
- Size being considered
- Notes
- Status
- Date added

Suggested statuses:

- Interested
- Comparing
- Shortlisted
- Bought
- Rejected
- Returned

The app shall show wishlist items as clean cards. Existing cards and saved photos must remain visible offline. External links may fail offline, but the app must not keep loading indefinitely.

### 4.4 Outfit Builder

The user shall be able to combine saved clothing items into an outfit. Version 1 should support:

- Selecting a top, bottom, and shoes.
- Adding an outfit name.
- Adding notes such as “office,” “movies,” or “trip.”
- Saving and editing the outfit.

### 4.5 Purchased Wardrobe

The user shall be able to move a wishlist item to the Purchased Wardrobe or add a purchased item manually.

Each purchased item should support:

- Photo
- Name
- Category
- Colour
- Size bought
- Purchase date
- Notes
- Care information, if known

## 5. Offline and synchronization requirements

The app shall be an installable Chrome Progressive Web App.

When offline:

- Guidance must open completely.
- Measurements must be viewable and editable.
- Existing wishlist items must be visible.
- Saved product photos must be visible.
- Outfit Builder and Purchased Wardrobe must work with already saved data.
- External product links must be marked as unavailable or simply fail safely.
- New online product information collection must be disabled.
- The user must see a clear Offline indicator.

When internet returns:

- Offline changes shall enter a sync queue.
- The app shall synchronize measurements, guidance statuses, wishlist records, photos, outfits, and purchased items.
- The app shall show Syncing and Synced states.
- Failed synchronization shall retry later without losing data.
- Conflicts shall be shown to the user instead of silently overwriting data.

## 6. Product-link handling

Version 1 shall allow manual entry of a product link and photo.

A later version may automatically collect product title, image, brand, and price from a pasted link. Automatic collection must be treated as optional because shopping websites may block access or provide incomplete information.

## 7. User interface requirements

- The interface must be clean and uncluttered.
- Main navigation must use clear tabs or navigation items.
- Switching tabs must be smooth.
- Guidance, Wishlist, Measurements, Outfit Builder, and Purchased Wardrobe must be easy to find.
- Cards, labels, statuses, and buttons must use consistent styling.
- Empty states must explain what the user can do next.
- Loading states must be short and clear.
- Offline and Syncing states must be visible.
- The app must work on Android Chrome and desktop Chrome.

## 8. Data and privacy requirements

- The app is personal and private.
- Personal measurements and wishlist information must not be publicly visible.
- Login should protect cloud-synchronized data.
- User-specific database permissions must be used.
- No payment details shall be stored.
- The user must be able to edit and delete saved items.
- The user should eventually be able to export or delete all app data.

## 9. Technical direction

- Frontend: installable Progressive Web App.
- Offline cache: service worker and local browser storage.
- Cloud hosting: Vercel or a similar HTTPS host.
- Cloud database and image storage: Supabase or equivalent.
- Sync: local pending-change queue with retry and conflict handling.

## 10. Version 1 acceptance criteria

Version 1 is acceptable when the user can:

1. Install the app in Chrome.
2. Open Guidance without internet.
3. Read and update Guidance statuses offline.
4. Save and edit measurements offline.
5. Create Wishlist items with links, photos, price, size, notes, and status.
6. View saved Wishlist items and photos offline.
7. Build and save a simple outfit.
8. Move a Wishlist item into Purchased Wardrobe.
9. See an Offline indicator.
10. See changes sync after internet returns.
11. Use smooth, clear tabs without visual clutter.

## 11. Open decisions before design

- Exact final app name: “vvr personal app” or another name.
- **Login is not required for the first prototype.** The prototype should open directly and work on the user’s device.
- Whether the first prototype should sync to the cloud or remain device-local.
- Whether product photos are uploaded manually or collected from links in Version 1.
- Whether the user wants light mode, dark mode, or both.
- Whether the app should include reminders or price tracking later.

