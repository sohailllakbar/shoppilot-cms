# Production Checklist

Run through this before pointing a real domain at a client store.

## 1. Environment

- [ ] `NODE_ENV=production` on the API (turns on HSTS and production error handling).
- [ ] `JWT_SECRET` and `COOKIE_SECRET` are long random values, different from development.
- [ ] `MONGODB_URI` points at the production database (with backups enabled at the host).
- [ ] `CORS_ORIGIN` lists exactly the storefront and admin origins, nothing else.
- [ ] `TRUST_PROXY` is set if the API sits behind a proxy or load balancer (hop count or `true`). Without it, rate limiting counts every visitor as the proxy's IP.
- [ ] Cloudinary keys are set (uploads, image resizing).
- [ ] `VITE_API_URL` (storefront) and `NEXT_PUBLIC_API_URL` (admin) point at the public API URL, set **at build time**.
- [ ] SMTP is configured if you want emailed admin logins and password resets.

## 2. Content the store owner must fill in (Settings)

- [ ] Store name, currency symbol, support email, logo.
- [ ] SEO title and description, and a social-share image. The storefront reads these for the browser tab, search results and link previews. Without them it falls back to the store name.
- [ ] Payment methods enabled, delivery fees and free-delivery threshold.
- [ ] At least one published Home hero, and publish the sections that should show on the home page.

## 3. Before launch

- [ ] Place a real test order end to end (sign in, add to cart, apply a coupon, check out). Cart and checkout need a customer sign-in, so this is a manual check.
- [ ] Open the storefront on a real phone: header menu, hero, product page, checkout.
- [ ] Confirm `/robots.txt` loads. Private pages (cart, checkout, account, wishlist, order confirmation) are marked `noindex`.
- [ ] A made-up URL such as `/nope` shows the branded "page not available" page.

## 4. Known gaps (decide before or after launch)

- **No `sitemap.xml`.** Stores are multi-tenant by hostname, so it needs an API route that knows the public host. Worth adding for SEO.
- **Rate limiting is per API instance** (in memory). Running several instances means each counts separately; move to a shared store (for example Redis) if you scale out.
- **Storefront is a client-rendered SPA.** Search engines that run JavaScript and link-preview bots that do will read the titles and tags; crawlers that don't will see an empty shell.

## 5. Checks to run on every release

```powershell
pnpm --filter @shoppilot/api exec tsc --noEmit
pnpm --filter @shoppilot/api exec vitest run
pnpm --filter @shoppilot/storefront exec tsc --noEmit
pnpm --filter @shoppilot/storefront exec vite build
pnpm --filter @shoppilot/admin exec tsc --noEmit
```
