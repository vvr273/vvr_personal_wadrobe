# vvr personal app

A private, device-local clothing companion PWA for Chrome on Android and desktop.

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
- Outfit Builder and Purchased Wardrobe.
- IndexedDB storage, offline app shell, and JSON export/import.

Personal records and photos stay in this browser on this device. There is no login or cloud sync in this prototype. Keep an exported backup if the data matters; clearing browser data can remove local records.
