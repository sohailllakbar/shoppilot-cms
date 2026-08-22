# ShopPilot CMS Module Status

## Project Control Room

## Project Goal

Build ShopPilot CMS as a reusable fashion commerce CMS platform with a backend API, admin CMS dashboard, and customer storefront.

## Current Phase

Product Detail Builder QA / UI polish

## Active Module

Final Product Detail Builder QA

## Admin UI Completed Modules

- Login
- Auth guard
- Admin layout/sidebar
- Dashboard
- Products
- Categories
- Customers
- Orders
- Inventory
- Invoices
- Payments
- Returns
- Settings
- Coupons
- Reviews
- CMS - Banners
- CMS - Pages
- CMS - FAQs
- Newsletter
- Contact Messages
- Shipping
- Tax
- Uploads
- Notifications
- Analytics
- Admin Sidebar Professional Structure
- Admin CMS Final Usability QA

## Admin UI In Progress

- None

## Admin UI Ready For Testing

- Hero Section Builder Professional Improvements
- Product Information Sections v2
- Home Website Builder sections
- Product Detail Page Builder
- Product Gallery Settings v2
- Product Information Block Order v2
- Product Attributes / Options v2
- Product Purchase Experience v2
- Product Trust, Delivery & Support Blocks v2
- Product Related Products / Recommendations v2

## Storefront UI Ready For Testing

- Storefront Dynamic Hero Section
- CMS-driven Home sections
- Product Detail Page v2 CMS settings
- Product Information Sections v2
- Product Gallery / zoom behavior
- Product attributes, options, and variants
- Product Purchase Experience v2
- Product Trust, Delivery & Support Blocks v2
- Product Related Products / Recommendations v2

## Storefront UI Pending Modules

- Final Product Detail Page QA

## Storefront UI Completed Modules

- Home Page
- Product Listing
- Product Detail base page
- Cart
- Checkout
- Order Success
- Checkout / Order Flow QA & Polish
- Customer account/auth
- Customer Account / Order History Polish
- Wishlist
- Category Pages
- Static CMS pages
- FAQ
- Contact
- Reviews
- Newsletter Form
- Storefront Polish / Client Readiness
- Final Mobile Device QA / Client Demo Review
- Client Demo Polish
- Client Walkthrough Prep
- Walkthrough Rehearsal
- Announcement Bar + Professional Footer
- Search Overlay / Search Page
- Storefront Search Results / Filtering Polish
- Storefront Product Listing / Collection Filtering Consolidation
- Collection Filters + Sort
- Storefront Category Listing Consolidation
- Catalog Browser QA / Visual Polish Pass
- Storefront Header / Mobile Navigation Final QA & Polish
- Footer CMS / Storefront Footer Final QA & Polish
- Static CMS Pages / Policy Pages Final Polish
- Global Storefront Client Demo QA Pass
- Product Card v2
- Product Detail visual polish v2
- Policy Pages + Footer Links
- Mobile Header Drawer
- Premium Navigation UX
- CMS Hero Image Upload

## Home Builder Modules Ready For Testing

- Shop by Collection section polish
- Shop by Category section polish
- Product Rows / New Arrivals section polish
- Promotional Banner section
- Testimonials section
- Newsletter section polish
- Footer Builder

## Product Detail Builder Modules Ready For Testing

- Product Detail Page Builder layout polish
- Product Gallery Settings v2
- Product Information Block Order v2
- Product Attributes / Options v2
- Product Purchase Experience v2
- Product Trust, Delivery & Support Blocks v2
- Product Information Sections v2
- Product Related Products / Recommendations v2

## Admin UI Pending Modules

- Final Product Detail Page QA

## Backend API Baseline

P0 backend APIs are documented and tested through `API_MATRIX.md` and the official Postman collection. Newer Product Detail Page Builder settings and Product Attributes / Options endpoints are documented but need focused Postman retesting.

## API Retest Required

- Products: structured attributes, options, and variants on create/update
- Settings: Product Detail Page Builder settings save/load/reset
- Product Attributes / Options: groups and definitions endpoints
- Cart: selected options and selected variant add/update/remove behavior
- Checkout/Orders: selected option and variant snapshots
- Customers: `/api/customers/me` should be added to the official Postman collection after the local smoke-tested account/order history endpoint is accepted.
- Products: expanded search/filter query support should be added to the official Postman collection after browser storefront QA.
- Collections: expanded collection-scoped catalog filters should be added to the official Postman collection after browser storefront QA.
- Categories: active category listing and category-scoped catalog route were smoke-tested; add `isActive` category list query to Postman when updating the collection.

## Blockers

- Authenticated Product Detail Builder save/reload QA is blocked locally because the ShopPilot API cannot connect to the configured MongoDB Atlas database from the current IP. Admin route compile and static UI checks were run; API-backed save/reload still needs retest when database access is available.

## Decisions Log

- 2026-08-09: `deleteStore` now cascade-deletes every tenant-scoped collection (see `apps/api/src/services/tenant-data.registry.ts`) inside one transaction before removing the Store record, instead of leaving that data orphaned. Verified against the live database with `apps/api/src/scripts/verify-store-deletion-cascade.ts` (all 34 tenant-scoped models). Storefront was also rebuilt from Next.js to a Vite + React Router SPA (`apps/storefront`); `apps/admin` and `apps/api` are otherwise unchanged by that migration except the API's CORS header allowlist.
- 2026-08-09: `Store.plan` now has real enforcement instead of being a cosmetic label — `apps/api/src/services/plan-limit.service.ts` defines per-plan product/staff-account caps (working defaults: free 25 products / 2 staff, starter 200 / 5, pro unlimited — adjust once real pricing is decided) and product creation / store-admin creation now reject once a store is at its plan's limit. The platform console's store detail page shows usage (e.g. "12 / 25") with a warning state at the limit. Verified against the live database with `apps/api/src/scripts/verify-plan-limits.ts`.
- 2026-08-10: Added a cross-store dashboard — `GET /api/stores/overview` (`apps/api/src/services/platform.service.ts`) aggregates delivered revenue, orders, products, and customers across every store plus a top-5-by-revenue ranking, and the platform console's `/platform/stores` page now shows this above the store list instead of just store counts. Fixed a real AsyncLocalStorage propagation bug along the way: tenant-scope bypass only holds if the scoped queries are constructed synchronously inside the same `tenantContextStorage.run()` call (one `Promise.all`), not one `run()` per query — see the comment in `platform.service.ts`. Verified against the live database with `apps/api/src/scripts/verify-platform-overview.ts`.
- 2026-08-10: Stores can now be created as `pending` instead of always going live immediately — `createStore` accepts `activateImmediately` (defaults to `true`, so the existing one-step flow is unchanged); unchecking it in the platform console's create-store form creates the store pending, blocking its admins from signing in (the store schema's `pending` default already existed but was previously unreachable — `createStore` always forced `"active"`). The store detail page gets a dedicated "Activate Store" action for pending stores, separate from the suspend/reactivate toggle. Verified against the live database with `apps/api/src/scripts/verify-store-approval-workflow.ts`.
- 2026-08-10: New store-admin logins and password resets are now emailed (added `nodemailer`; see `apps/api/src/utils/mailer.ts` and `email-templates.ts`), not just shown once in the browser. Degrades gracefully — with `SMTP_HOST`/`SMTP_PORT` unset (the default), account creation and password reset still work exactly as before and the platform console UI says so explicitly instead of claiming an email was sent. The welcome email is skipped for a pending store (its login is blocked anyway) rather than sending a misleading "here's your login" before it's usable. Verified against the live database with `apps/api/src/scripts/verify-email-delivery.ts` (fallback path only — no real SMTP credentials are configured in this environment).
- 2026-08-12: Added store impersonation and a platform audit log, closing two related gaps at once. `POST /api/stores/:id/impersonate` (platform_admin only, active stores only) mints a normal auth token for the target store admin with a short 30-minute expiry and an informational `impersonatedBy` claim, surfaced through `/api/auth/me` so the admin UI can show a persistent "Viewing as..." banner with an explicit exit action (`apps/admin/app/lib/auth.ts`'s `beginImpersonation`/`endImpersonation`/`getImpersonatorSession`). New `AuditLogModel` (not tenant-scoped, deliberately excluded from cascade delete so history survives a deleted store) records `store.created/updated/activated/suspended/reactivated/deleted/admin_created/admin_password_reset/impersonation_started`, written best-effort (never blocks the action it describes) from every platform console mutation; viewable at `/platform/audit-log` with store/action filters, and linked from each store's detail page ("View activity"). Along the way, fixed a second instance of the AsyncLocalStorage-propagation bug first found in `platform.service.ts` — `impersonateStore`'s `runAsStore` callback now explicitly awaits its query, since returning an un-awaited lazy Mongoose query/aggregate loses tenant context by the time it actually executes. Verified against the live database with `apps/api/src/scripts/verify-impersonation-and-audit-log.ts` (15 assertions: token claims, rejection on suspended/adminless stores, and every audit action actually recorded).
- `API_MATRIX.md` remains the API truth source.
- `MODULE_STATUS.md` is the working module tracker.
- `docs/PROJECT_CONTROL.md` is the roadmap and decision log.
- Admin UI work moves one module at a time.
- Backend refactors happen only when approved or when UI testing proves an API issue.
- Storefront work starts only after the admin UI phase reaches the agreed milestone.
- Storefront UI must be mobile-first and fully responsive before each module is marked complete.

## Next Steps

- Retest Product Detail Builder authenticated save/reload once the ShopPilot API database connection is available.
- Retest expanded Settings and Product Attributes / Options endpoints in Postman when admin session is stable.
- Update `MODULE_STATUS.md` after each module milestone.
- Update `API_MATRIX.md` only when API contracts change.

## Recommended Next Storefront Module

Admin CMS Final Usability QA

## Do Not Start Yet

- New modules outside the current scope
- Backend refactors unless approved
- New backend APIs unless storefront testing proves a gap
