# UI/UX Design Document

## January 2027 extension — Expense Tracker / Soft Modern

The root home screen offers **vvr Wardrobe** and **vvr Expense Tracker**. Existing clothing navigation remains inside Wardrobe, with a return-to-apps control.

Expense Tracker uses a light lavender/grey background, violet controls, rounded white cards, colourful labelled charts, and compact mobile-first spacing. Primary body/form text is at least 14px; compact chart values and labels use readable 12px text. Interactive controls offer at least 44px touch targets. Its styling is scoped to avoid altering Wardrobe. No promotional slogans or implementation explanations appear on its dashboard.

- Top: compact single Expense Tracker title, return-to-apps control, and backup button. Remove duplicate app branding on mobile. Local/offline status sits beside the page title.
- Overview: month controls with a compact custom-range toggle; always-visible All/Kotak/Savings filters; prominent spending amount; transaction count, largest expense, and daily average with calendar-day count. A compact current-month comparison precedes the category chart. Keep the first chart visible sooner at 390×844 (verified start below 600px). Category donut has clickable labelled amount/percentage rows; trend retains expandable date/value alternatives; factual spending insights and recent expenses follow. Average calculation expands below the charts with the exact denominator; missing comparisons use explicit empty text. Singular/plural category labels are correct for zero, one, and many.
- Bottom navigation: Overview / Add Expense / Transactions. Reserve bottom space including device safe-area padding so navigation never covers chart labels or list actions. No floating add button.
- Add Expense: autofocus decimal numeric amount input; date/time; two full account buttons; category selector. More details starts collapsed, including when editing, and contains paid-for, payment app, paid-to, place, and notes. The page scrolls to Save above navigation even in a reduced-height viewport. Use Android viewport resizing when the keyboard opens. Save only confirms after IndexedDB commits.
- Transactions: shared date/account filters, category and independent payment-method filters plus text search. Group the newest-first list under local-date headings with group totals. Include Back to overview for category drill-down. Details/edit/delete dialog retains focus handling and explicit deletion confirmation.
- Empty data yields zero summaries and descriptive chart/list placeholders, never invented sample spending.

Requested visual source: `docs/prototypes/expense-three-prototypes.html`, third theme (Soft Modern). At inspection, this file was absent; only `aeropostale-polo-reference.md` existed in that directory. Until the HTML is supplied, use the written approved direction above and document that exact visual matching remains unverified.

## 1. Product

**vvr personal app** — a private, offline-first personal clothing companion.

## 2. Design goals

- Clean and uncluttered.
- Easy for a beginner to understand.
- Smooth tab switching.
- Clear storage of clothing data.
- Works well on Android Chrome and desktop Chrome.
- Guidance remains useful without internet.
- Every important action gives visible feedback.

## 3. Visual direction

### Style

Use a calm, simple, modern interface with generous spacing and clear labels. Avoid crowded dashboards, unnecessary animations, and complex fashion terminology.

### Suggested colours

- Background: warm white or very light grey.
- Primary: dark navy or deep blue.
- Secondary: muted beige or soft blue.
- Success/synced: green.
- Offline/warning: amber.
- Error: red.
- Text: dark charcoal.

The colour system should also remain readable in dark mode if dark mode is added later.

### Typography

- Use one highly readable sans-serif font.
- Large page titles.
- Medium section headings.
- Comfortable body-text size, especially on mobile.
- Use plain labels such as “Save item,” “Mark understood,” and “Add measurement.”

## 4. Navigation

### Mobile navigation

Use a bottom navigation bar with five destinations:

1. Home
2. Guidance
3. Wishlist
4. Outfits
5. Wardrobe

Measurements should be accessible from Home and from a profile/settings button.

### Desktop navigation

Use a left sidebar with the same destinations. The sidebar can collapse to icons when the screen is narrow.

### Global header

Every screen should show:

- App name or current page title.
- Offline, Syncing, or Synced status.
- Profile/settings button.

## 5. Screen designs

## 5.1 Home / Dashboard

### Purpose

Give the user a simple starting point and show useful progress.

### Layout

1. Greeting and app title.
2. Connection status card.
3. Quick actions:
   - Continue Guidance
   - Add measurement
   - Add wishlist item
   - Build an outfit
4. Progress cards:
   - Guidance lessons completed.
   - Wishlist items shortlisted.
   - Measurements completed.
5. Recently added wishlist items.

### Empty state

“Welcome. Start by learning the basics or adding your measurements.”

## 5.2 Guidance

### Purpose

Teach clothing concepts in small, understandable lessons.

### Layout

- Page title: Guidance.
- Search field.
- Category filters:
  - Clothing types
  - Sizing
  - Fit
  - Colours
  - Occasions
  - Shopping
- Lesson cards with:
  - Title
  - Short explanation
  - Status badge
  - Estimated reading time

### Lesson detail

- Back button.
- Lesson title.
- Simple explanation.
- Examples.
- “What to remember” box.
- Status control:
  - Not started
  - Learning
  - Understood
  - Need practice
  - Completed
- Previous and next lesson buttons.

### Offline behavior

All Guidance content must be available offline. The screen should not show a loading spinner for already cached lessons.

## 5.3 Measurements

### Purpose

Store body measurements and shopping-size notes.

### Layout

- Page title: Measurements.
- Explanation: “Use centimetres where possible. These measurements help compare size charts.”
- Measurement cards:
  - Chest
  - Waist
  - Shoulder
  - Hip/seat
  - Inseam
  - Height
  - Weight
- Clothing-size notes:
  - Comfortable T-shirt size
  - Comfortable shirt size
  - Trouser waist
  - Preferred fit
  - Brand-specific notes
- Save button.
- Last updated date.

### Validation

- Accept numbers and reasonable units.
- Do not require every field.
- Explain missing values without blocking the user from saving.

### Offline behavior

Measurements can be viewed, edited, and saved offline.

## 5.4 Wishlist

### Purpose

Store clothing products the user may want to buy.

### Layout

- Page title: Wishlist.
- Search field.
- Filter button.
- Sort button.
- Add item button.
- Grid on desktop, one-column cards on mobile.

### Wishlist card

Show:

- Product photo.
- Product name.
- Brand.
- Category and colour.
- Price.
- Size being considered.
- Status badge.
- Favourite/shortlist control.
- Open link button.
- More actions menu.

### Add wishlist item

Use a form or bottom sheet with:

- Product link.
- Add/upload photo.
- Product name.
- Brand.
- Category.
- Colour.
- Price.
- Size.
- Notes.
- Status.
- Save item button.

### Offline behavior

- Existing saved cards and photos remain visible.
- Add/edit/delete changes can be stored locally.
- External product links show “Internet required” when offline.
- Automatic product-detail collection is disabled offline.

## 5.5 Wishlist comparison

### Purpose

Help the user choose between saved items.

### Flow

1. Select two or more wishlist cards.
2. Tap Compare.
3. Show a comparison table or stacked comparison cards.
4. Compare price, brand, colour, fit, material, rating, return information, and notes.
5. Add a decision label:
   - Best for office
   - Best value
   - Best-looking
   - Best for travel
   - Do not buy

## 5.6 Outfit Builder

### Purpose

Combine saved clothing into practical outfits.

### Layout

- Page title: Outfit Builder.
- Saved outfit cards.
- Create outfit button.
- Outfit canvas with slots:
  - Top
  - Bottom
  - Shoes
  - Optional outer layer
- Occasion selector:
  - Office
  - Friends
  - Movies
  - Lunch
  - Trip
  - Other
- Outfit name and notes.
- Save outfit button.

### Empty state

“Save a few wishlist or wardrobe items first, then combine them into an outfit.”

## 5.7 Purchased Wardrobe

### Purpose

Track clothes the user owns.

### Layout

- Category filters.
- Search and sort.
- Wardrobe item cards.
- Add item button.
- Move from Wishlist action.

### Wardrobe item card

- Photo.
- Name.
- Category.
- Colour.
- Size bought.
- Purchase date.
- Care notes.
- Outfit usage count, later feature.

## 5.8 Settings and profile

### Options

- App name/profile.
- Measurements shortcut.
- Sync status and last sync time.
- Install app guidance.
- Export data.
- Delete all data.
- Theme preference, later feature.

Destructive actions such as deleting all data must require confirmation.

## 6. Important states

### Offline

Show an amber banner or compact status chip:

“Offline — saved guidance and data are available.”

### Syncing

Show:

“Syncing changes…”

Do not block the user from reading or editing local data.

### Synced

Show:

“Synced just now.”

### Sync failed

Show:

“Could not sync. Your changes are safe and will retry.”

### Empty states

Every empty section must explain:

- What the section is for.
- What the user can do next.
- A primary action button.

## 7. Interaction rules

- Use one primary action per screen.
- Keep Save buttons visible on forms.
- Confirm successful saves with a brief message.
- Preserve unsaved form data if the user temporarily loses internet.
- Avoid unexpected navigation after saving.
- Use consistent back behavior on mobile.
- Keep external links in a new browser tab where appropriate.
- Never show an endless spinner; show a retry or offline explanation.

## 8. Core user flows

### First launch

1. Show app welcome screen.
2. Explain that the app works offline.
3. Offer “Start with Guidance” and “Add measurements.”
4. Cache core Guidance content.
5. Show Home.

### Save a product

1. Open Wishlist.
2. Tap Add item.
3. Paste product link.
4. Add or confirm photo and details.
5. Choose status.
6. Save.
7. Show the new card.

### Offline edit and later sync

1. User edits a measurement or wishlist item offline.
2. App saves locally immediately.
3. App adds the change to the pending-sync queue.
4. Internet returns.
5. App syncs automatically.
6. App shows Synced.

## 9. Accessibility

- Use readable contrast.
- Make tap targets large enough for mobile.
- Use labels for icons.
- Do not communicate meaning through colour alone.
- Support keyboard navigation on desktop.
- Use clear focus states.
- Use semantic headings and form labels.

## 9.1 Prototype access

The first prototype does not require login. On launch, the user should go directly to the app. Login and cloud-account access may be added later if multi-device synchronization is enabled.

## 10. Design acceptance criteria

The design is approved when:

1. The main navigation is understandable without explanation.
2. The user can find Guidance and Wishlist immediately.
3. The user can understand Offline, Syncing, and Synced states.
4. Forms clearly show what information is required.
5. Wishlist cards show the most important product data at a glance.
6. The interface does not feel crowded on mobile.
7. The same design language works on desktop and Android Chrome.

## 11. Next design deliverable

Create low-fidelity wireframes for:

- Home
- Guidance list
- Guidance detail
- Measurements
- Wishlist list
- Add wishlist item
- Wishlist comparison
- Outfit Builder
- Purchased Wardrobe
- Settings/profile

