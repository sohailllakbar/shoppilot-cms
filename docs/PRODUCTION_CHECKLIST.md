# Production Checklist

Run through this before pointing a real domain at a client store. [GOING_LIVE.md](GOING_LIVE.md) explains how to do each step.

## 1. Environment

- [ ] `NODE_ENV=production` on the API (turns on HSTS and production error handling).
- [ ] `JWT_SECRET` is a long random value, different from development.
- [ ] `pnpm --filter @shoppilot/api run create-admin` was run on the live database. It also switches off the old admin whose password is in the public code.
- [ ] The platform admin has switched on the second step under **Password and safety**: this account opens every shop. Lost the phone and the spare codes? Run `create-admin` again with the same email.
- [ ] `MONGODB_URI` points at the production database (with backups enabled at the host).
- [ ] `CORS_ORIGIN` lists exactly the storefront and admin origins, nothing else. `https://*.example.com` stands for every shop on that domain.
- [ ] `TRUST_PROXY` is set if the API sits behind a proxy or load balancer (the number of proxies; `true` counts as 1). Without it, rate limiting counts every visitor as the proxy's IP. With too high a number, a visitor can make up an address and is never stopped.
- [ ] Cloudinary keys are set (uploads, image resizing).
- [ ] `VITE_API_URL` (storefront) and `NEXT_PUBLIC_API_URL` (admin) point at the public API URL, set **at build time**.
- [ ] The storefront runs with `pnpm --filter @shoppilot/storefront start` after its build (`PORT`, default 3000; `API_URL` if the server reaches the API at another address). This server also draws each page before sending it, which is what makes the store fast.
- [ ] When you update: **the API first, then the storefront.** A new storefront names its store in a way an old API does not know, and would show the default store's products.
- [ ] SMTP is configured if you want emailed admin logins and password resets.

## 2. Content the store owner must fill in (Settings)

- [ ] Store name, currency symbol, support email, logo.
- [ ] SEO title and description, and a social-share image. The storefront reads these for the browser tab, search results and link previews. Without them it falls back to the store name.
- [ ] Payment methods enabled, delivery fees and free-delivery threshold.
- [ ] At least one published Home hero, and publish the sections that should show on the home page.

## 3. Before launch

- [ ] Place a real test order end to end (add to bag, apply a coupon, check out). Do it once as a guest and once signed in.
- [ ] Open the storefront on a real phone: header menu, hero, product page, checkout.
- [ ] Confirm `/sitemap.xml` lists the store's products, and share a product link to check its preview.
- [ ] Confirm `/robots.txt` loads. Private pages (cart, checkout, account, wishlist, order confirmation) are marked `noindex`.
- [ ] A made-up URL such as `/nope` shows the branded "page not available" page.

## 4. Known gaps (decide before or after launch)

- **How many people at once?** Measured up to 1,000, see [Busy days](BUSY_DAYS.md). One copy of the API and one of the store were quick for 600.
- **Rate limiting is per API instance** (in memory). Running several instances means each counts separately; move to a shared store (for example Redis) if you scale out.
- **Public answers are kept in each API instance for up to one minute.** Saving in the admin clears them at once on the instance that saved. With several instances, or a change made directly in the database, shoppers can see the old version for up to a minute.
- **Pages are drawn on the store's own server.** `pnpm --filter @shoppilot/storefront start` draws the home, product list, product, category and collection pages, and the browser takes them over. If the API answers too slowly (over half a second), or on the other pages, the browser draws the page itself. A static-only host still works, but then every page is drawn in the browser, slower, and without titles and link previews per page.
- **One known security report is left open on purpose** (`pnpm audit --prod`, checked 29 December 2026). `zod` 3 can use a lot of memory when it checks a very long list: we measured 190 MB for one message of 1 MB. The real fix needs zod 4, which means rewriting every validation file. Until then the API stops such a message before zod sees it: over 1 MB, or more than 40,000 values, is answered with 413 (`message-size.middleware.ts`). The report itself stays until zod 4 is in. Move to it as its own task.

## 5. Checks to run on every release

```powershell
pnpm --filter @shoppilot/api exec tsc --noEmit
pnpm --filter @shoppilot/api exec vitest run
pnpm --filter @shoppilot/storefront exec tsc --noEmit
pnpm --filter @shoppilot/storefront run build
pnpm --filter @shoppilot/admin exec tsc --noEmit
pnpm audit --prod
```

The `apps/api/src/scripts/verify-*.ts` files test the API against a real database. Each one makes a temporary store and deletes it. Run `verify-tenant-isolation.ts` after any change to the database package or to `tenant-scope.plugin.ts`: it proves that one store cannot read, change or delete another store's data.
