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
