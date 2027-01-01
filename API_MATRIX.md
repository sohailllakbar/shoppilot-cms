# ShopPilot CMS API Matrix

This document tracks backend API documentation, Postman readiness, and tested status by module.

**Last check:** 2026-12-25. Every address of the API is in this list and in the Postman file. A test (`apps/api/src/routes/apiList.test.ts`) fails when one is missing.

## Status Rules

- Endpoint status values: `working`, `partial`, `broken`, `missing`, `untested`.
- Module status values: `Pending`, `In Progress`, `Ready for Postman Testing`, `Tested - Working`, `Tested - Partial`, `Tested - Broken`, `Missing`, `Needs Fix`, `Retest Required`, `Complete`.
- A P0 module is marked `Complete` only when its required P0 endpoints are documented and reported working from Postman testing.
- `access test`: a test knocks on the address as every role and checks who gets in. The rules behind it have their own tests, and `pnpm --filter @shoppilot/api run verify` shops through a temporary store.
- This matrix currently uses the user's 2026-05-24 Postman testing report as test evidence for P0 module completion.

## Priority Rules

- `P0`: Critical platform modules required before more admin/storefront work.
- `P1`: Important commerce, storefront, and CMS modules.
- `P2`: Supporting admin/reporting modules.

## Module Status Summary

| No. | Priority | Module | Module status | Notes |
|---|---|---|---|---|
| 01 | P0 | Health | Complete | Tested in Postman; required endpoint working. |
| 02 | P0 | Auth | Complete | Tested in Postman; token dependency for protected modules. |
| 03 | P0 | Categories | Complete | Tested in Postman; provides category IDs for products. |
| 04 | P0 | Products | Tested - Partial | Core product endpoints tested in Postman; 2026-06-20 E2E QA passed structured product create/list/get with attributes, options, variants, and stock decrement. Product update/delete with expanded contract still needs formal Postman retest. |
| 05 | P0 | Customers | Complete | Tested in Postman; admin customer operations working. Customer-owned `/api/customers/me` passed local smoke testing for account summary and order history. |
| 06 | P0 | Orders | Complete | Tested in Postman; upstream for invoices, payments, and returns. |
| 07 | P0 | Inventory | Complete | Tested in Postman; product stock operations working. |
| 08 | P0 | Payments | Complete | Tested in Postman; payment lifecycle operations working. |
| 09 | P0 | Invoices | Complete | Tested in Postman; invoice lifecycle operations working. |
| 10 | P0 | Returns | Complete | Tested in Postman; return/refund lifecycle operations working. |
| 11 | P0 | Settings | Tested - Partial | Core settings tested in Postman; 2026-06-20 local retest confirmed public settings read for payment/delivery rules. Expanded Product Detail Page Builder save/load fields still need focused Postman retest. |
| 12 | P1 | Cart | Tested - Working | Tested app module API; 2026-06-20 E2E QA passed cart add with selected options and selected variant. |
| 13 | P1 | Checkout | Tested - Working | Tested app module API; 2026-06-20 focused retest confirmed store-controlled delivery fee, payment-method availability enforcement against store settings, order creation, cart clearing, and stock decrement. |
| 14 | P1 | Coupons | Tested - Working | Tested app module API; admin list summary now returns full promotion metrics with coupon pagination. |
| 15 | P1 | Wishlist | Tested - Working | Tested app module API. |
| 16 | P1 | Reviews | Tested - Working | Added public approved-featured testimonials endpoint for storefront home sections; admin list now returns full moderation summary metrics and supports product-name search. |
| 17 | P1 | CMS - Banners | Tested - Working | API only: the store does not show these by themselves, so the admin page is gone. Older home page sections can still borrow one (`linkedBanner`). |
| 18 | P1 | CMS - Pages | Tested - Working | Tested app module API. |
| 19 | P1 | CMS - FAQs | Tested - Working | Tested app module API. |
| 20 | P1 | Newsletter | Tested - Working | Tested app module API. |
| 21 | P1 | Contact | Tested - Working | Tested app module API. |
| 22 | P1 | Shipping | Tested - Working | Tested app module API; 2026-06-20 focused retest aligned admin zone search query validation and escaped shipping zone regex filters. |
| 23 | P1 | Tax | Tested - Working | Tested app module API. |
| 24 | P1 | Uploads | Tested - Working | Tested app module API. |
| 25 | P2 | Notifications | Tested - Working | Tested app module API. |
| 26 | P2 | Analytics | Tested - Working | Tested app module API. |
| 27 | P1 | Navigation Builder | Ready for Postman Testing | Postman folder synced on 2026-06-20; implemented and smoke-tested public active endpoint. |
| 28 | P1 | Page Sections | Ready for Postman Testing | Postman folder synced on 2026-06-20; implemented and smoke-tested public active endpoint. |
| 29 | P1 | Collections | Ready for Postman Testing | Postman folder synced on 2026-06-20; collection slug filtering/sorting passed local storefront catalog smoke testing. |
| 30 | P1 | Announcement Bar | Ready for Postman Testing | Postman folder synced on 2026-06-20 for public bar, settings, item CRUD/status/reorder; formal Postman run still pending. |
| 31 | P1 | Hero Section Builder | Ready for Postman Testing | Postman folder synced on 2026-06-20 for admin get/update and public active hero endpoint. |
| 32 | P1 | Product Attributes / Options | Ready for Postman Testing | Postman folder synced on 2026-06-20; structured product/cart/checkout E2E path passed, endpoint-level attributes/definitions Postman retest pending. |
| 33 | P1 | Product Detail Page Builder Settings | Retest Required | Stored through `/api/settings`; gallery, info block order, attributes/options display, purchase controls, and trust/info settings need focused save/load/storefront retest. |
| 34 | P0 | Platform Stores / Multi-Tenant Isolation | Ready for Postman Testing | Store root entity, platform-admin store management, tenant-scoped models, storefront `X-Store-Slug` context, and migration/isolation scripts are implemented; formal Postman and two-store browser smoke testing still required. |

## Tested Dependency Chain

1. Auth provides admin bearer tokens.
2. Categories provide category IDs.
3. Products provide product IDs.
4. Orders provide downstream order IDs.
5. Inventory, Invoices, Payments, and Returns use product/order/customer/payment records.
6. Settings supports store configuration.

## Cross-cutting: Security Headers and Rate Limiting

All responses carry `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer` (plus HSTS when `NODE_ENV=production`); `X-Powered-By` is removed and JSON bodies are capped at 1 MB and 40,000 values (list items and fields, on all levels); more is answered with `413`. Broken JSON is answered with `400`, and a `400` for wrong fields names at most 100 of them. Public write endpoints are rate-limited per client IP (in-memory, per API instance) and answer `429` with a `Retry-After` header when exceeded:

| Endpoint | Limit |
| --- | --- |
| `POST /api/auth/login`, `POST /api/auth/register` | 20 per 15 minutes, and at most 30 sign-in attempts per 15 minutes for one email, from all visitors together |
| `POST /api/auth/login/code` | Counts together with signing in. After 10 wrong codes in a row no code of the app is looked at for 12 hours, only spare codes |
| `POST /api/uploads/image` | 200 per 10 minutes |
| `POST /api/uploads/copy` | 1,500 per 10 minutes |
| `POST /api/contact/messages` | 8 per 10 minutes |
| `POST /api/newsletter/subscribe` | 10 per 10 minutes |
| `POST /api/reviews` | 10 per 10 minutes |
| `/api/reviews/of-order/:code` | 60 per 10 minutes |
| `POST /api/coupons/validate` | 30 per 10 minutes |
| `POST /api/card-payments/pay` | 15 per 10 minutes |
| `POST /api/card-payments/look` | 30 per 10 minutes |
| `POST /api/card-payments/messages/…` | 600 per minute. A card company sends again later what was refused |
| `PUT /api/card-payments/companies/:company` | 20 per 10 minutes |
| `PATCH /api/newsletter/unsubscribe` | 10 per 10 minutes |
| `POST /api/auth/forgot-password` | 5 per 15 minutes |
| `POST /api/auth/reset-password` | 10 per 15 minutes |
| `PATCH /api/auth/password` | 10 per 15 minutes for one account |
| `POST /api/auth/second-step/…` | Counts together with changing the password |

**Public read rules:** for products, categories, collections, pages, FAQs, banners, navigation and page sections, visitors and customers only ever get live content (active, or published) from the list and by-slug endpoints, whatever filter they send. The `/:id` lookups need a staff sign-in.

Set `TRUST_PROXY` to the number of proxies in front of the API (`true` counts as 1) so the real visitor IP is counted. Never a higher number than there really are: a visitor could then make up a new address for every try.

### Who may call which address

`apps/api/src/routes/access.routes.txt` lists every address with the roles that get in. A test knocks on each one as every role and fails when the list and the API disagree. After a wanted change, rewrite it with `UPDATE_ACCESS=1 npx vitest run src/routes/access.routes.test.ts` in `apps/api` and read the difference. `pnpm --filter @shoppilot/api run verify borders` proves that one store cannot reach another store's records through any of them.

## P0: Health

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/health` | Public | Inline route in `health.routes.ts` / `getDatabaseStatus` | None | API service name, status, database status, timestamp | working |

## P0: Auth

**Module status:** Complete

**Multi-store note:** `platform_admin` users are global and have `storeId: null`. Store-level users and customers require a resolved store context. Customer login/registration is scoped to the active store so the same customer email can safely exist at different client stores.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/auth/register` | Public; customer accounts only; rate limited | `registerController` / `registerUser` | Body: `name`, `email`, `password` (min 8); other fields are ignored | Auth `token` and safe `user`; 409 if the email is taken in this store; 403 if the store is not active | working |
| POST | `/api/auth/login` | Public | `loginController` / `loginUser` | Body: `email`, `password`; optional `device` (how it calls itself) | Auth `token` and safe `user` (for the store team with `storeCountry`, where their store is); updates `lastLoginAt`. With the second step on: `needsCode: true` and `ticket` (10 minutes) instead; 403 when that comes from a store | working |
| POST | `/api/auth/login/code` | Public; rate limited | `finishLoginController` / `finishLogin` | Body: `ticket`, `code` (6 numbers of the app, or a spare code); optional `device` | Auth `token`, safe `user`, `spareCodesLeft`; 400 wrong or used code; 401 ticket too old; 429 too many wrong codes | access test, `verify sign-in` |
| POST | `/api/auth/forgot-password` | Public; customers only; 5 per 15 minutes | `forgotPasswordController` / `requestPasswordReset` | Body: `email` | Same message whether or not the account exists; emails a single-use link valid 30 minutes (needs SMTP) | working |
| POST | `/api/auth/reset-password` | Public; reset token; 10 per 15 minutes | `resetPasswordController` / `resetPassword` | Body: `token`, `password` (min 8) | Sets the new password and ends earlier sessions; 400 if the link is invalid, used or expired | working |
| PATCH | `/api/auth/password` | Authenticated bearer token; 10 per 15 minutes for one account; not while viewing as somebody else | `changePasswordController` / `changePassword` | Body: `currentPassword`, `password` (min 8) | New `token` and safe `user`; every other session of this person ends; 400 when the password they have now is wrong | access test |
| GET | `/api/auth/me` | Authenticated bearer token | `meController` / `UserModel.findById` | Header: `Authorization: Bearer <token>` | Current safe `user`; for the store team also `storeSlug`, the short name of their store, and `storeCountry`, where it is: the admin writes days, sizes and some words as people do there | working |
| POST | `/api/auth/logout` | Admin team and platform | `logoutController` / `endSession` | None | none: this device is signed out, and hears no news anymore | access test, `verify sign-in` |
| GET | `/api/auth/safety` | Admin team and platform; not while viewing as somebody else | `readSafetyController` / `readSecondStep`, `listSessions` | None | `secondStep` (`isOn`, `since`, `spareCodesLeft`), `devices` where this person is signed in | access test, `verify sign-in` |
| DELETE | `/api/auth/sessions/:id` | The same | `endSessionController` / `endSession` | Address: `id` | none: that device is signed out | access test, `verify sign-in`, `verify borders` |
| POST | `/api/auth/sessions/end-others` | The same | `endOtherSessionsController` / `endSessions` | None | none: every device but this one is signed out | access test, `verify sign-in` |
| POST | `/api/auth/second-step/start` | The same | `startSecondStepController` / `startSecondStep` | Body: `password` | `secret`, `address` for the QR code; on only after `confirm` within 30 minutes | access test, `verify sign-in` |
| POST | `/api/auth/second-step/confirm` | The same | `confirmSecondStepController` / `confirmSecondStep` | Body: `code` | `spareCodes`: ten, shown once | access test, `verify sign-in` |
| POST | `/api/auth/second-step/spare-codes` | The same | `renewSpareCodesController` / `renewSpareCodes` | Body: `password`, `code` | `spareCodes`: ten new ones, the old ones stop working | access test, `verify sign-in` |
| POST | `/api/auth/second-step/off` | The same | `stopSecondStepController` / `stopSecondStep` | Body: `password`, `code` | none | access test, `verify sign-in` |

## P0: Platform Stores / Multi-Tenant Isolation

**Module status:** Ready for Postman Testing

Tenant context is seeded for every request by `tenantContextMiddleware`. Public storefront requests should send `X-Store-Slug: <store-slug>`. A plain `GET` without that header may name the store as `?_store=<store-slug>` instead: the storefront does this for public reads, so the browser does not have to ask for CORS permission first. Anything that changes data still needs the header; single-store/local deployments may use `DEFAULT_STORE_ID`. Tenant-scoped models fail closed when no store context exists unless a deliberate internal bypass is used.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/stores` | `platform_admin` | `createStoreController` / `createStore` | Body: `name`, `slug`, optional `plan` | Created active client store | untested |
| GET | `/api/stores` | `platform_admin` | `listStoresController` / `listStores` | Pagination query, optional `search`, `status` | Store list with pagination | untested |
| GET | `/api/stores/slug/:slug` | `platform_admin` | `getStoreBySlugController` / `getStoreBySlug` | Param: store slug | Store by slug | untested |
| GET | `/api/stores/:id` | `platform_admin` | `getStoreOverviewController` / `getStoreOverview` | Param: store ObjectId | Store details, order summary, product/customer counts, admins | untested |
| PATCH | `/api/stores/:id` | `platform_admin` | `updateStoreController` / `updateStore` | Body: optional `name`, `plan`, `status` | Updated store | untested |
| DELETE | `/api/stores/:id` | `platform_admin` | `deleteStoreController` / `deleteStore` | Body: `confirmSlug` | Deletes store record after slug confirmation; tenant data is not cascaded | untested |
| POST | `/api/stores/:id/admins` | `platform_admin` | `createStoreAdminController` / `createStoreAdmin` | Body: `name`, `email`, `password` | Created store admin safe user | untested |
| PATCH | `/api/stores/:id/admins/:adminId/reset-password` | `platform_admin` | `resetStoreAdminPasswordController` / `resetStoreAdminPassword` | Params: store/admin IDs | New temporary admin password | untested |
| GET | `/api/stores/:id/copy` | `platform_admin` | `makeShopCopyController` / `makeShopCopy` | Params: store ID | Not JSON: a gzip file with one line for each record (`utils/shop-copy.ts`). Passwords are locked with the secret of this server | access test, `verify shop-copy` |
| POST | `/api/stores/copies` | `platform_admin` | `openShopCopyController` / `openShopCopy` | Query: `name`, `slug`, `withLife` (`false`: without customers and orders, and without the contact and bank details of the old owner). Body: the file itself, `application/gzip` | `store`, `counts`, `leftOut` (emails that already sign in to another admin), `withoutPassword` (people of a file from another server); 400 for a file that is not complete, 409 when the address is taken | access test, `verify shop-copy` |
| DELETE | `/api/stores/:id/admins/:adminId/second-step` | `platform_admin` | `removeSecondStepController` / `removeSecondStep` | Params: store/admin IDs | `admin`: the second step is off, and every device of this person is signed out. For a lost phone; written in the audit log | access test |

**Operational scripts**

| Command | Purpose | Status |
|---|---|---|
| `pnpm --filter @shoppilot/api migrate:multi-tenant` | Creates/backfills default store, stamps `storeId`, rebuilds indexes, prints `DEFAULT_STORE_ID` | implemented |
| `pnpm --filter @shoppilot/api exec tsx src/scripts/verify-tenant-isolation.ts` | Dev sanity check proving store A cannot list or directly fetch store B category data | implemented |
| GET | `/api/stores/kits` | Platform admin | `listShopKitsController` / `listShopKits` | None | `kits` (one for each trade: `type`, `look`, `primaryColor`, `secondaryColor`, `photo`, `products`, `productCount`) and `countries` (`country`, `currency`) | access test |
| POST | `/api/stores/open` | Platform admin | `openShopController` / `openShop` | Body: `type`, `look`, `primaryColor`, `secondaryColor`, `name`, `slug`, `country`, `owner` (`name`, `email`), optional `phone`, `email`, `plan`, `activateImmediately` | A finished shop with sample products that takes no orders yet: `store`, `owner` (`email`, `password`, shown only now, and `emailed`). 409 names the field that is taken. When something fails, nothing of the shop stays behind | `verify-open-shop` |
| GET | `/api/stores/overview` | Platform admin | `getPlatformOverviewController` / `getPlatformOverview` | None | `stores`, `orderSummary`, `productCount`, `customerCount`, `sales` (one amount for each currency), `topStores` with their own `currencySymbol` | access test |
| GET | `/api/stores/audit-log` | Platform admin | `listAuditLogsController` / `listAuditLogs` | Query: optional `page`, `limit`, `search`, `storeId`, `action` (store.created / store.updated / store.activated / store.suspended / store.reactivated / store.deleted / store.admin_created / store.admin_password_reset / store.impersonation_started / permission.denied) | `items`, `pagination` | access test |
| POST | `/api/stores/:id/impersonate` | Platform admin | `impersonateStoreController` / `impersonateStore` | Address: `id`. Body: optional `adminId` | `token` for 30 minutes, `admin`, `store` | access test |

## P0: Categories

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/categories` | Public; visitors and customers only get live content | `listCategoriesController` / `listCategories` | Pagination query, optional `search`, `isActive` | Category `items` with `productCount` (all products), `liveProductCount`, `coverImage`, `hasSizeChart` and `pagination` | working |
| GET | `/api/categories/summary` | Admin: `super_admin`, `store_admin` | `categorySummaryController` / `getCategorySummary` | None | Total, active, and inactive category counts for CMS summary cards | working |
| GET | `/api/categories/:id` | Staff: `super_admin`, `store_admin` | `getCategoryController` / `getCategoryById` | Param: category ObjectId | `category` | working |
| POST | `/api/categories` | Admin: `super_admin`, `store_admin` | `createCategoryController` / `createCategory` | Body: category fields, optional `sizeChart` (`unit` "in", "cm" or "", `note`, `columns`, `rows` of `size` + `values`) | Created `category` | working |
| PATCH | `/api/categories/:id` | Admin: `super_admin`, `store_admin` | `updateCategoryController` / `updateCategory` | Param: category ObjectId; body: category fields; `sizeChart` as on create, or `null` to remove it | Updated `category` | working |
| DELETE | `/api/categories/:id` | Admin: `super_admin`, `store_admin` | `deleteCategoryController` / `deleteCategory` | Param: category ObjectId | Deleted `category`; returns 409 when products still reference the category | working |

## P0: Products

**Module status:** Retest Required

Core product CRUD was previously tested and working. Since then, product create/update gained structured attributes, customer-selectable options, embedded variants, and downstream selected-option cart/order behavior. Retest product create/update before returning this module to complete.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/products` | Public; visitors and customers only get live content | `listProductsController` / `listProducts` | Pagination query, optional `ids` (up to 100 with commas), `category`, `isActive`, `isFeatured`, `search`, `minPrice`, `maxPrice`, `inStockOnly`, `soldOutOnly`, `onSale`, `tag`, `attribute` (`metal:Gold\|metal:Silver\|stone:Pearl`: the same question means "or", another question means "and"), `size`, `color` (several with commas), `sort` | Product `items` with populated category and `pagination`; `search` with `sort=relevance` (default) needs every word, in any order, best match first; `closestMatches: true` when only some words matched; supports storefront search/filter/sort UX | working |
| GET | `/api/products/filters` | Public; live products only | `getProductFiltersController` / `getProductFilters` | Optional query: `category` (ObjectId), `collection` (slug) | `filters`: sizes, colors (label, hex), `names` (what this shop calls them, such as "Ring size" and "Metal"), tags, `attributes` (up to 6 questions, each with `key`, `label` and up to 16 `values`), price range, `hasSale` | working |
| GET | `/api/products/slug/:slug` | Public; live products only. A signed-in owner gets their own store | `getProductBySlugController` / `getLiveProductBySlug` | Param: product slug (or ObjectId, for older links) | `product` with populated category and, in `goesWith`, live products with what a card needs; `articles`: up to 3 of the journal that talk about it; 404 when missing or hidden | working |
| GET | `/api/products/:id` | Staff: `super_admin`, `store_admin` | `getProductController` / `getProductById` | Param: product ObjectId | `product` with populated category, and name and photo of the products in `goesWith` | working |
| POST | `/api/products` | Admin: `super_admin`, `store_admin` | `createProductController` / `createProduct` | Body: product catalog fields, including newer optional structured `attributes`, customer-selectable `options`, and embedded `variants`; optional `goesWith` (up to 8 product ids), `photoStory` (up to 4: `image`, `title`, `text`), `beforeAfter` (`before`, `after`, `note`) and `personalText` (`label`, `hint`, `maxLength`, `isRequired`: what the buyer writes) | Created `product` | partial |
| PATCH | `/api/products/:id` | Admin: `super_admin`, `store_admin` | `updateProductController` / `updateProduct` | Param: product ObjectId; body: product fields, including newer optional structured `attributes`, customer-selectable `options`, and embedded `variants`; `goesWith`, `photoStory`, `beforeAfter`, `personalText` as when creating (null takes the last two away). Products of another store in `goesWith` are left out | Updated `product` | partial |
| PATCH | `/api/products/several` | Store team: manager, owner | `changeSeveralProductsController` / `changeSeveralProducts` | Body: `ids` (up to 200) and `change` with exactly one of `isActive`, `isFeatured`, `category`, `pricePercent` (-90 to 300, moves every price of the product; a running sale follows) | `changed` | `verify-several-products` |
| DELETE | `/api/products/several` | Store team: manager, owner | `deleteSeveralProductsController` / `deleteSeveralProducts` | Body: `ids` (up to 200) | `deleted` | `verify-several-products` |
| DELETE | `/api/products/samples` | Admin: `super_admin`, `store_admin` | `removeSampleProductsController` / `removeSampleProducts` | None | `removed`. Takes away the products that came with a new shop. A sample that the owner has saved is no sample any more and stays | `verify-open-shop` |
| DELETE | `/api/products/:id` | Admin: `super_admin`, `store_admin` | `deleteProductController` / `deleteProduct` | Param: product ObjectId | Deleted `product` | working |
| POST | `/api/products/ai/copy` | Store team: manager, owner | `generateProductCopyController` / `generateProductCopy` | Body: `productName`; optional `category`, `keyFeatures` (list), `tone` (premium / playful / minimal / bold), `price` | The written words; 503 when no AI key is set | access test |

## P0: Customers

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/customers/me` | Authenticated customer bearer token | `getCustomerMeController` / `getAuthenticatedCustomerAccount` | Query: optional `limit` for recent orders | Current customer profile, stats, and recent orders tied to the authenticated customer's email | working |
| GET | `/api/customers/me/addresses` | Shopper with an account | `listAddressesController` / `listAddresses` | Query: optional `country`, whose fields `form` has | `addresses` (`id`, `name`, `phone`, `street`, `city`, `region`, `postcode`, `addressCode`, `country`, and `text`: all on one line), the usual one first; `countries`: all that the shop sends to, its own first; and `form`: the fields an address has in the country of the shop, or in `country` | access test, `verify addresses`, `verify other-countries` |
| POST | `/api/customers/me/addresses` | Shopper with an account | `addAddressController` / `addAddress` | Body: `customerName`, `customerPhone` (with its country code for another country), `shippingAddress` (the street); `city`, `region`, `postcode`, `addressCode` as the country needs them; optional `country`, else that of the shop | The same as the GET. The new one is first, the same one twice is kept once, 10 at most. 400 names each field that is missing or wrong in this country, and `country` when the shop does not send there | access test, `verify addresses`, `verify other-countries` |
| PUT | `/api/customers/me/addresses/:id` | Shopper with an account | `changeAddressController` / `changeAddress` | The same body; optional `isFirst`: from now on the usual one | The same as the GET; 404 when it is not one of their own | access test, `verify addresses` |
| DELETE | `/api/customers/me/addresses/:id` | Shopper with an account | `removeAddressController` / `removeAddress` | None | The same as the GET | access test, `verify addresses` |
| GET | `/api/customers` | Store team: viewer, manager, owner | `listCustomersController` / `listCustomers` | Pagination; `show` (all / again / none), `sort` (recent / spent / orders / name), optional `search` (name, email, phone in any form, tag, note) | `customers`: everybody who bought, with or without an account, and everybody with an account; `counts` for the three lists | access test, `verify customers` |
| GET | `/api/customers/email/:email` | Store team: viewer, manager, owner | `getCustomerByEmailController` / `getCustomerByEmail` | Param: email | `customer`, their last 50 `orders`, and `returns`, `reviews`, `messages`; 404 for somebody who neither bought nor has an account | access test, `verify customers` |
| PATCH | `/api/customers/email/:email` | Store team: manager, owner | `updateCustomerController` / `updateCustomer` | Body, all optional: `phone`, `tags`, `notes`, `isBlocked` (only with an account: no more sign-in) | Same as the GET | access test, `verify customers` |

## P0: Orders

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/orders` | Staff with orders manage permission | `createOrderController` / `createOrder` | Body: customer, shipping, item, amount, payment fields | Created `order` with calculated totals | working |
| POST | `/api/orders/track` | Public, rate limited | `trackOrderController` / `trackOrder` | `orderNumber`, `phone` | `order` progress, items, `paidSoFar`, `askedInAdvance`, `saysPaid` (`amount`, `reference`, `payTo`, `at`, `state` `waiting`/`notFound`), `waitsForCard` and `returns` (`canAsk`, `until`, latest `request`); never the name, email or address | working |
| POST | `/api/orders/track/paid` | Public, rate limited | `sayPaidController` / `sayPaid` | `orderNumber`, `phone`, `reference` (number of the transfer), `amount`, `payTo` (number of the account it went to) | `saysPaid`. Proves nothing: a `pending` payment waits under "To check", and the order stays unpaid until somebody marks that payment as paid or failed (the customer gets an email either way). A second call before that corrects the first; `409` when the order does not wait for money | working |
| POST | `/api/orders/track/return` | Public, rate limited | `requestReturnController` / `requestReturn` | `orderNumber`, `phone`, `requestType` (`return`/`exchange`), `reason`, `details`, `items` (`index`, `quantity`) | `requestNumber`; `409` outside the store's `returnDays` or while a request is open | working |
| GET | `/api/orders/by-hand/people` | Store team: staff, manager, owner | `findPeopleController` / `findPeople` | Query: `search`, two letters or more of a name, a phone or an email | `people` (up to 6): `key`, `name`, `phone`, `email`, `country`, `address`, `city`, `region`, `postcode`, `addressCode`, `orders`, `lastOrderAt` | access test, `verify order-by-hand` |
| POST | `/api/orders/by-hand/quote` | Store team: staff, manager, owner | `quoteByHandController` / `quoteOrderByHand` | Body: `from` (`whatsapp`/`phone`/`social`/`counter`), `items` (as in the bag), `paymentMethod`; optional `country` (else that of the shop), `region` (for a tax of one state), `city`, `couponCode`, `giftCodes`, `customerPhone`, `customerEmail`, `less`, `lessReason` | What it costs, worked out as at the checkout, with `credits` and `toPay`; `taxWaiting`: names of taxes that come on top once the state is there; `countries`: all that the shop sends to, its own first; `address`: the fields an address has in the country that was asked for; `cityNeeded`, and `problem` when it cannot be sent like this. Nothing is saved | access test, `verify order-by-hand`, `verify other-countries` |
| POST | `/api/orders/by-hand` | Store team: staff, manager, owner (`less` and `isPaid`: manager, owner) | `takeByHandController` / `takeOrderByHand` | The same body and `ticket` (a new UUID for each order), `customerName`, `customerPhone`, `shippingAddress` (all three not for `counter`; a phone in another country needs its country code); `region`, `postcode`, `addressCode` (what the country of the parcel needs, else 400 with the names of the fields); optional `customerEmail`, `deliveryNote`, `expectedTotal`, `expectedToPay`, `isPaid` | `order`: `confirmed`, or at the counter `delivered` and paid. The same `ticket` twice gives the same order. `409` when the total is another one | access test, `verify order-by-hand`, `verify addresses` |
| GET | `/api/orders` | Admin: `super_admin`, `store_admin` | `listOrdersController` / `listOrders` | Pagination query, optional `status`, `search`, `payment` (`outstanding` = unpaid or failed and not cancelled, or `unpaid`/`paid`/`failed`/`refunded`); search supports customer name/email/phone and generated `ORD-xxxxxx` order references | `orders` and `pagination` | working |
| PATCH | `/api/orders/:id/came-back` | Admin: `super_admin`, `store_admin` (owner, manager, staff) | `cameBackController` / `setCameBack` | `reason` (`refused`, `nobody`, `address`, `other`), `isSellable` (default true) | A parcel nobody took: the order is cancelled with `cameBack {at, reason, isSellable}`, its pieces go back on sale unless `isSellable` is false, and the customer gets an email about it. Only for an order that is on its way, or delivered and not paid (409 otherwise). Any other status takes `cameBack` away again | working |
| PATCH | `/api/orders/:id/ask-advance` | Admin: `super_admin`, `store_admin` (owner, manager, staff) | `askInAdvanceController` / `askInAdvance` | `amount` (less than the whole sum) | Remembers in `askedInAdvance` what the customer was asked to pay before the parcel leaves, so the page of the order shows it | working |
| POST | `/api/orders/:id/advance` | Admin: `super_admin`, `store_admin` (owner, manager) | `recordAdvanceController` / `recordAdvance` | `amount`, `paymentReference` | A part of the money before the parcel leaves. Adds a payment, and the order says it in `paidSoFar`. The whole sum or more is a 400: that is `mark-paid`. `undo-payment` takes the last one back | working |
| GET | `/api/orders/couriers` | Admin: `super_admin`, `store_admin` | `listCouriersController` / `listCouriers` | None | The couriers this shop has used, last one first: `couriers[{name, link}]`. `link` has `{number}` in the place of the tracking number and is learned from the newest parcel with a link. A parcel saved with a courier and a number but no link gets its link from it | working |
| GET | `/api/orders/summary` | Admin: `super_admin`, `store_admin` | `orderSummaryController` / `getOrderSummary` | None | Order counts by status/payment plus total, delivered, and open order value metrics, and money still to collect (`outstandingOrders`, `outstandingValue`, `deliveredUnpaidOrders`, `deliveredUnpaidValue`) | working |
| GET | `/api/orders/:id` | Admin: `super_admin`, `store_admin` | `getOrderController` / `getOrderById` | Param: order ObjectId | `order` | working |
| PATCH | `/api/orders/:id/status` | Admin: `super_admin`, `store_admin` | `updateOrderStatusController` / `updateOrderStatus` | Param: order ObjectId; body: `status` | Updated `order`. `cancelled` returns the items to stock; leaving `cancelled` reserves them again (`400` if sold meanwhile). `409` while the order waits for a card payment (only `cancelled` is possible then). Emails the customer on `confirmed`, `shipped`, `delivered`, `cancelled` (needs SMTP) | working |
| PATCH | `/api/orders/:id/mark-paid` | Staff with orders manage permission (Owner, Manager) | `markOrderPaidController` / `markOrderAsPaid` | Param: order ObjectId; body: optional `paymentReference` | Updated `order`; records a payment for the open amount and settles the order's single open invoice. `400` when already paid, refunded or cancelled; `409` when the customer has just paid by card | working |
| PATCH | `/api/orders/:id/undo-payment` | Staff with orders manage permission (Owner, Manager) | `undoOrderPaymentController` / `undoOrderPayment` | Param: order ObjectId | Updated `order` set back to unpaid; the payment record stays as `cancelled`. Only for payments recorded with `mark-paid` | working |
| DELETE | `/api/orders/:id` | Admin: `super_admin`, `store_admin` | `deleteOrderController` / `deleteOrder` | Param: order ObjectId | Delete success message; an order not yet shipped returns its items to stock | working |

## P0: Inventory

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/inventory` | Admin: `super_admin`, `store_admin` | `createInventoryController` / inventory service | Body: inventory record fields | Created inventory record | working |
| GET | `/api/inventory` | Admin: `super_admin`, `store_admin` | `listInventoryController` / inventory service | Pagination/filter query, including `search`, `stockStatus`, `isActive`, low-stock, warehouse/supplier, product, and sorting | Inventory list, pagination, and summary including missing product link cleanup count. Quantities follow the product's real stock, so orders and cancellations show here at once | working |
| GET | `/api/inventory/shelf` | Store team: viewer, manager, owner | `listStockShelfController` / `listStockShelf` | Query: `page`, `limit`, `search`, `show` (all / low / out) | The simple stock list: every product with a line for each size or colour for sale, `counts` for the three views, `lowStockFrom`. No record has to be made first | `verify-stock-shelf` |
| PATCH | `/api/inventory/shelf` | Store team: manager, owner | `setStockController` / `setStock` | Body: `product`, `variantId` (empty without choices), `from` (the number the person saw), `to` | `stock` as it is now, `waiting` (customers who asked for a message). Only the difference is added, so an order in between is not lost | `verify-stock-shelf` |
| GET | `/api/inventory/shelf/:productId/changes` | Store team: viewer, manager, owner | `listStockChangesController` / `listStockChanges` | Param: product ObjectId | The last 20 changes: who, when, which size, before and after; `recordId` for the supplier page | `verify-stock-shelf` |
| GET | `/api/inventory/low-stock` | Admin: `super_admin`, `store_admin` | `listLowStockInventoryController` / inventory service | Low-stock query | Low-stock inventory records | working |
| GET | `/api/inventory/out-of-stock` | Admin: `super_admin`, `store_admin` | `listOutOfStockInventoryController` / inventory service | Query | Out-of-stock inventory records | working |
| GET | `/api/inventory/product/:productId` | Admin: `super_admin`, `store_admin` | `getInventoryByProductController` / inventory service | Param: product ObjectId | Inventory record for product | working |
| GET | `/api/inventory/:id/history` | Admin: `super_admin`, `store_admin` | `listInventoryHistoryController` / inventory service | Param: inventory ObjectId; history query | Inventory history records | working |
| PATCH | `/api/inventory/:id/adjust` | Admin: `super_admin`, `store_admin` | `adjustStockController` / inventory service | Param: inventory ObjectId; body: adjustment data | Adjusted stock | working |
| PATCH | `/api/inventory/:id/restock` | Admin: `super_admin`, `store_admin` | `restockInventoryController` / inventory service | Param: inventory ObjectId; body: restock data | Restocked inventory | working |
| PATCH | `/api/inventory/:id/reserve` | Admin: `super_admin`, `store_admin` | `reserveStockController` / inventory service | Param: inventory ObjectId; body: reserve data | Reserved stock | working |
| PATCH | `/api/inventory/:id/release` | Admin: `super_admin`, `store_admin` | `releaseReservedStockController` / inventory service | Param: inventory ObjectId; body: release data | Released reserved stock | working |
| PATCH | `/api/inventory/:id/status` | Admin: `super_admin`, `store_admin` | `updateInventoryStatusController` / inventory service | Param: inventory ObjectId; body: status data | Updated inventory status | working |
| GET | `/api/inventory/:id` | Admin: `super_admin`, `store_admin` | `getInventoryByIdController` / inventory service | Param: inventory ObjectId | Inventory detail | working |
| PATCH | `/api/inventory/:id` | Admin: `super_admin`, `store_admin` | `updateInventoryController` / inventory service | Param: inventory ObjectId; body: inventory fields | Updated inventory record | working |
| DELETE | `/api/inventory/:id` | Admin: `super_admin`, `store_admin` | `deleteInventoryController` / inventory service | Param: inventory ObjectId | Deleted inventory record | working |

## P0: Payments

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/payments` | Admin: `super_admin`, `store_admin` | `createPaymentTransactionController` / payment service | Body: payment transaction fields | Created payment transaction | working |
| GET | `/api/payments/summary` | Admin: `super_admin`, `store_admin` | `getPaymentSummaryController` / payment service | Summary query | Payment summary metrics | working |
| GET | `/api/payments/order/:orderId` | Admin: `super_admin`, `store_admin` | `getPaymentsByOrderController` / payment service | Param: order ObjectId | Payments for order | working |
| GET | `/api/payments/invoice/:invoiceId` | Admin: `super_admin`, `store_admin` | `getPaymentsByInvoiceController` / payment service | Param: invoice ObjectId | Payments for invoice | working |
| GET | `/api/payments` | Admin: `super_admin`, `store_admin` | `listPaymentTransactionsController` / payment service | Pagination/filter query, including `folder` (check / received / returned / failed), `search`, `paymentStatus`, `paymentMethod`, amount/date filters, and sorting | Payment transaction list with filtered summary | working |
| PATCH | `/api/payments/:id/status` | Admin: `super_admin`, `store_admin` | `updatePaymentStatusController` / payment service | Param: payment ObjectId; body: status data | Updated payment status | working |
| PATCH | `/api/payments/:id/mark-paid` | Admin: `super_admin`, `store_admin` | `markPaymentAsPaidController` / payment service | Param: payment ObjectId; body: paid data | Payment marked paid | working |
| PATCH | `/api/payments/:id/mark-failed` | Admin: `super_admin`, `store_admin` | `markPaymentAsFailedController` / payment service | Param: payment ObjectId; body: failure data | Payment marked failed | working |
| PATCH | `/api/payments/:id/mark-refunded` | Admin: `super_admin`, `store_admin` | `markPaymentAsRefundedController` / payment service | Param: payment ObjectId; body: refund data | Payment marked refunded | working |
| GET | `/api/payments/:id/history` | Admin: `super_admin`, `store_admin` | `getPaymentHistoryController` / payment service | Param: payment ObjectId; history query | Payment history | working |
| GET | `/api/payments/:id` | Admin: `super_admin`, `store_admin` | `getPaymentTransactionByIdController` / payment service | Param: payment ObjectId | Payment detail | working |
| PATCH | `/api/payments/:id` | Admin: `super_admin`, `store_admin` | `updatePaymentTransactionController` / payment service | Param: payment ObjectId; body: payment fields | Updated payment transaction | working |
| DELETE | `/api/payments/:id` | Admin: `super_admin`, `store_admin` | `deletePaymentTransactionController` / payment service | Param: payment ObjectId | Deleted payment transaction | working |

## P0: Card Payments

**Module status:** The door is complete. No real payment company is connected yet (tasks 82 and 83 of `docs/MASTER_PLAN.md`), so the list of companies is empty on a real server and no shop can switch the card on.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Tested by |
|---|---|---|---|---|---|---|
| GET | `/api/card-payments/companies` | Owner only | `listPaymentCompaniesController` / `listPaymentCompanies` | None | `companies`: `id`, `name`, `keys` (`id`, `name`, `ending`: only the last four letters), `isConnected`, `isOn`, `isTest`, `savedAt`, `messagesTo` (the address the owner gives to the company) | `verify card-door` |
| PUT | `/api/card-payments/companies/:company` | Owner only; 20 per 10 minutes | `saveKeysController` / `saveKeys` | Body: `keys`, by the id of each field; an empty one keeps the key from before | `companies`. The company is asked first: 400 when it does not know the keys, 503 when it does not answer. 409 while somebody may be paying with the old ones. Never repeats a key | `verify card-door` |
| PATCH | `/api/card-payments/companies/:company` | Owner only | `switchCompanyController` / `switchCompany` | Body: `isOn` | `companies`. One company is on at a time. 409 without keys, or with keys that are only for trying out | `verify card-door` |
| DELETE | `/api/card-payments/companies/:company` | Owner only | `removeKeysController` / `removeKeys` | Address: `company` | `companies`. Every open pay page is ended first; 409 when that is not sure | `verify card-door` |
| POST | `/api/card-payments/pay` | Public; 15 per 10 minutes | `payOrderController` / `payOrder` | Body: `orderNumber`, `phone`, as for `POST /api/orders/track` | `address` (the page of the company where the shopper pays) and `endsAt`. The same page again while it is right. 409 when the order is paid or over, 503 when the company does not answer | `verify card-door` |
| POST | `/api/card-payments/look` | Public; 30 per 10 minutes | `lookAtPaymentController` / `lookAtPayment` | Body: `orderNumber`, `phone` | `isPaid`, `toPay`. Asks the company how the page stands, for a shopper who comes back before its message does | `verify card-door` |
| POST | `/api/card-payments/messages/:company/:storeId` | The signature of the company; 600 per minute | `takeMessageController` / `takeMessage` | The message letter by letter as the company sent it, with its own header | 200 also for a message that is not about one of our pages. 400 without the right signature, 404 for a shop without this company, 5xx when it should be sent again | `verify card-door` |

How an order is paid once and never twice:

- `POST /api/checkout` with `card` makes the order with `waitsForCard` and answers with `payAt`. Its pieces are kept. Nobody gets an email, and it cannot be confirmed, before the money is there.
- Only the company's word counts: a signed message, or its answer when we ask. That a shopper comes back proves nothing.
- One page per order is open at a time, and before another one opens, the company says how the old one stands. Two unique indexes make one page one payment, so the same message may come twice, late, or at the same moment on two servers.
- Before the shop writes money down by hand, calls the order off or deletes it, the page is ended. When the customer was quicker, the answer is 409.
- Money that comes all the same (for an order that is over, or too much) is written down, and the shop hears that it has to give it back.
- The keys are locked with the secret of the server, the shop and the company together. With a new `JWT_SECRET` the owner types them again. They are never in a copy of the shop.

A new company is one file that fills in `PaymentCompany` (`apps/api/src/services/paymentCompanies.ts`): which keys it has, and how to open, look at and end a page and read a message. Everything else is in `cardDoor.service.ts`, the same for all. `apps/api/src/scripts/standInCompany.ts` plays a company in tests.

## P0: Invoices

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/invoices/summary` | Admin: `super_admin`, `store_admin` | `getInvoiceSummaryController` / invoice service | Summary query | Invoice summary metrics | working |
| GET | `/api/invoices/number/:invoiceNumber` | Admin: `super_admin`, `store_admin` | `getInvoiceByNumberController` / invoice service | Param: invoice number | Invoice by number | working |
| GET | `/api/invoices/order/:orderId` | Admin: `super_admin`, `store_admin` | `getInvoicesByOrderController` / invoice service | Param: order ObjectId | Invoices for order | working |
| POST | `/api/invoices/order/:orderId` | Admin: `super_admin`, `store_admin` | `createInvoiceForOrderController` / invoice service | Param: order ObjectId; no body | The order's invoice: the one it has already (200) or a new one with the order's own amounts (201). 400 for a cancelled or refunded order | working |
| POST | `/api/invoices` | Admin: `super_admin`, `store_admin` | `createInvoiceController` / invoice service | Body: invoice fields | Created invoice | working |
| GET | `/api/invoices` | Admin: `super_admin`, `store_admin` | `listInvoicesController` / invoice service | Pagination/filter query, including `folder` (unpaid / paid / cancelled), `search`, `invoiceStatus`, `paymentStatus`, method, amount/date filters, and sorting | Invoice list | working |
| PATCH | `/api/invoices/:id/status` | Admin: `super_admin`, `store_admin` | `updateInvoiceStatusController` / invoice service | Param: invoice ObjectId; body: status data | Updated invoice status | working |
| PATCH | `/api/invoices/:id/mark-paid` | Admin: `super_admin`, `store_admin` | `markInvoicePaidController` / invoice service | Param: invoice ObjectId; body: paid data | Invoice marked paid | working |
| PATCH | `/api/invoices/:id/mark-unpaid` | Admin: `super_admin`, `store_admin` | `markInvoiceUnpaidController` / invoice service | Param: invoice ObjectId; body: unpaid data | Invoice marked unpaid | working |
| PATCH | `/api/invoices/:id/cancel` | Admin: `super_admin`, `store_admin` | `cancelInvoiceController` / invoice service | Param: invoice ObjectId; body: cancellation data | Invoice cancelled | working |
| GET | `/api/invoices/:id` | Admin: `super_admin`, `store_admin` | `getInvoiceByIdController` / invoice service | Param: invoice ObjectId | Invoice detail | working |
| PATCH | `/api/invoices/:id` | Admin: `super_admin`, `store_admin` | `updateInvoiceController` / invoice service | Param: invoice ObjectId; body: invoice fields | Updated invoice | working |
| DELETE | `/api/invoices/:id` | Admin: `super_admin`, `store_admin` | `deleteInvoiceController` / invoice service | Param: invoice ObjectId | Deleted invoice | working |

## P0: Returns

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/returns` | Staff with orders manage permission | `createReturnRequestController` / return service | Body: return request fields | Created return request | working |
| GET | `/api/returns/summary` | Admin: `super_admin`, `store_admin` | `getReturnRequestSummaryController` / return service | Summary query | Return request summary metrics | working |
| GET | `/api/returns/order/:orderId` | Admin: `super_admin`, `store_admin` | `getReturnRequestsByOrderController` / return service | Param: order ObjectId | Return requests for order | working |
| GET | `/api/returns/customer/:email` | Admin: `super_admin`, `store_admin` | `getReturnRequestsByCustomerController` / return service | Param: customer email | Return requests for customer | working |
| GET | `/api/returns` | Admin: `super_admin`, `store_admin` | `listReturnRequestsController` / return service | Pagination/filter query, including `folder` (open / waiting / finished), `search`, request/refund/return status, type, reason, amount/date filters, and sorting | Return request list | working |
| PATCH | `/api/returns/:id/status` | Admin: `super_admin`, `store_admin` | `updateReturnRequestStatusController` / return service | Param: return ObjectId; body: status data | Updated return status. With `restockAllowed` the items go back into stock, once. The refund is also recorded on the order's payment, so the order, its invoice and the sales figures follow | working |
| PATCH | `/api/returns/:id/approve` | Admin: `super_admin`, `store_admin` | `approveReturnRequestController` / return service | Param: return ObjectId; body: approval data | Return request approved | working |
| PATCH | `/api/returns/:id/reject` | Admin: `super_admin`, `store_admin` | `rejectReturnRequestController` / return service | Param: return ObjectId; body: rejection data | Return request rejected | working |
| PATCH | `/api/returns/:id/mark-received` | Admin: `super_admin`, `store_admin` | `markReturnReceivedController` / return service | Param: return ObjectId; body: receipt data | Return marked received | working |
| PATCH | `/api/returns/:id/mark-refunded` | Admin: `super_admin`, `store_admin` | `markRefundProcessedController` / return service | Param: return ObjectId; body: `refundedAmount`, `refundMethod` and more. `store_credit` gives credit: first back to the gift cards that paid for the order, the rest on a new card (`creditCard`). 409 when money is given back for what a gift card paid | Refund marked processed | `verify gift-cards` |
| GET | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `getReturnRequestByIdController` / return service | Param: return ObjectId | Return request detail | working |
| PATCH | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `updateReturnRequestController` / return service | Param: return ObjectId; body: return request fields | Updated return request | working |
| DELETE | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `deleteReturnRequestController` / return service | Param: return ObjectId | Deleted return request | working |

## P1: Stock Requests

Shoppers leave a phone number for a sold-out product or size. Admin page: `/waiting-customers`.

| Method | Path | Access | Controller / Service | Input | Output | Status |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/stock-requests` | Public, rate limited | `createStockRequestController` / `createStockRequest` | `product`, `phone`, optional `variantId`, `choices` (option names of this product), `name` | Message only; `409` when it can be bought already; asking twice is accepted once | working |
| GET | `/api/stock-requests` | Staff with orders view | `listStockRequestsController` / `listStockRequests` | Optional `status` (`waiting`/`told`) | `groups` per product and choice with `state` (`ready`/`soldOut`/`hidden`/`deleted`), `pieces` and `people` | working |
| PATCH | `/api/stock-requests/:id` | Staff with customer contact manage | `updateStockRequestController` / `updateStockRequest` | `status` (`waiting`/`told`) | Message only | working |
| DELETE | `/api/stock-requests/:id` | Staff with orders manage | `deleteStockRequestController` / `deleteStockRequest` | None | Message only | working |

## P0: Settings

**Module status:** Retest Required

Core settings endpoints were previously tested and working. The endpoint contract has since expanded with Product Detail Page Builder controls, so a focused settings retest is required before marking this module complete again.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/settings` | Public | `getStoreSettingsController` / settings service | None | Current store settings, including storefront header logo/name/action visibility fields, announcement bar fields, social links, policy links, footer defaults, and product detail page builder fields | partial |
| PATCH | `/api/settings` | Admin: `super_admin`, `store_admin` | `updateStoreSettingsController` / settings service | Body: store settings fields, including `payTo` (up to 6 accounts: `kind` `bank`/`wallet`, `name`, `title`, `number`) and `payNote`, from which `bankTransferDetails` is made, `taxNumber` (printed on invoices, max 40), `storeType` (what the shop sells: `clothes`, `jewellery`, `skincare`, `haircare`, `shoes`, `perfume`, `home`, `electronics` or `other`), `storeLook` (`clean`, `magazine`, `fine`, `soft`, `bold` or `warm`), `bagRemindersEnabled`, `giftsEnabled`, `giftWrapEnabled`, `giftWrapPrice`, `giftWrapText`, `primaryColor`, `secondaryColor`, `headerLogoEnabled`, `headerStoreNameEnabled`, `headerSearchEnabled`, `headerAccountEnabled`, `headerWishlistEnabled`, `headerCartEnabled`, `headerCartLabel`, `announcementBarEnabled`, `announcementText`, `announcementLinkLabel`, `announcementLinkUrl`, internal/external policy URLs, ids for ads and visitor numbers (`metaPixelId`, `tiktokPixelId`, `googleAnalyticsId`: only the exact form of each id is accepted, empty = nothing is loaded; `askBeforeTracking`), and product detail controls such as `productPageTemplate`, `productPageBreadcrumbStyle`, `productPageMediaLayout` (`thumbs_left`, `thumbs_bottom`, `clean` or `grid` = all photos in two columns), gallery settings (`productPageImageFit`, `productPageImageAspectRatio`, `productPageZoomMode`, `productPageShowThumbnails`, `productPageBadgePosition`, `productPageMobileGalleryMode`), `productPageInfoStyle`, `productPageInfoBlocks` ordered block configuration, `productPageInfoSections` long-form section configuration, `productPageDefaultProductType`, purchase controls (`productPagePrimaryCtaLabel`, `productPageShowBuyNow`, `productPageBuyNowLabel`, `productPageShowWishlistButton`, `productPageWishlistLabel`, `productPageShowQuantitySelector`, `productPageCartFeedbackStyle`, `productPageSoldOutLabel`, `productPageShowLowStockMessage`, `productPageLowStockThreshold`, `productPagePurchaseButtonLayout`, `productPagePurchaseButtonSize`, `productPageStickyBuyEnabled`), trust controls (`productPageShowTrustNotes`, `productPageTrustBlockLayout`, `productPageTrustBlocks` for delivery/returns/secure checkout/support/guarantee/payment confidence), recommendation controls (`productPageRelatedTitle`, `productPageRelatedEyebrow`, `productPageRelatedDescription`, `productPageRelatedSource`, `productPageRelatedLimit`, `productPageRelatedLayout`, `productPageRelatedDesktopColumns`, `productPageRelatedMobileColumns`, `productPageRelatedShowViewAll`), size guide, product attributes/specifications controls (`productPageShowAttributes`, `productPageAttributesTitle`, `productPageAttributesDisplayMode`, `productPageShowAttributeGroups`, `productPageMobileAttributesMode`), variant summary controls (`productPageShowVariantSummary`, `productPageVariantSummaryLabel`), legacy SKU/category/tag visibility fallback, care/shipping copy, ask-question visibility fallback, and related products visibility | Updated store settings | partial |
| POST | `/api/settings/reset` | Admin: `super_admin`, `store_admin` | `resetStoreSettingsController` / settings service | None | Reset/default store settings | working |
| GET | `/api/settings/plan-usage` | Store owner | `getPlanUsageController` / `getPlanUsage` | None | `plan`, `products` and `staffAccounts`: `used` and `limit` | access test |
| POST | `/api/settings/onboarding/dismiss` | Store team: manager, owner | `dismissOnboardingController` / `dismissOnboarding` | None | `settings` | access test |

## P1: Product Attributes / Options

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/product-attributes/groups` | Admin: `super_admin`, `store_admin` | `listAttributeGroupsController` / product attribute service | Query: pagination, optional `search` | Attribute groups and pagination | untested |
| POST | `/api/product-attributes/groups` | Admin: `super_admin`, `store_admin` | `createAttributeGroupController` / product attribute service | Body: `name`, `slug`, optional `description`, `order`, `enabled` | Created attribute group | untested |
| PATCH | `/api/product-attributes/groups/:id` | Admin: `super_admin`, `store_admin` | `updateAttributeGroupController` / product attribute service | Param: group ObjectId; body: editable group fields | Updated attribute group | untested |
| DELETE | `/api/product-attributes/groups/:id` | Admin: `super_admin`, `store_admin` | `disableAttributeGroupController` / product attribute service | Param: group ObjectId | Disabled attribute group | untested |
| GET | `/api/product-attributes/definitions` | Admin: `super_admin`, `store_admin` | `listAttributeDefinitionsController` / product attribute service | Query: pagination, optional `search`, `type`, `enabled`, `useForVariants` | Attribute definitions and pagination | untested |
| POST | `/api/product-attributes/definitions` | Admin: `super_admin`, `store_admin` | `createAttributeDefinitionController` / product attribute service | Body: reusable definition fields including type, group, choices, behavior flags, category IDs | Created attribute definition | untested |
| PATCH | `/api/product-attributes/definitions/:id` | Admin: `super_admin`, `store_admin` | `updateAttributeDefinitionController` / product attribute service | Param: definition ObjectId; body: editable definition fields | Updated attribute definition | untested |
| DELETE | `/api/product-attributes/definitions/:id` | Admin: `super_admin`, `store_admin` | `disableAttributeDefinitionController` / product attribute service | Param: definition ObjectId | Disabled attribute definition with product usage count | untested |

Product create/update now accepts structured `attributes`, customer-selectable `options`, and embedded `variants` while preserving legacy `sizes` and `colors`. Cart add accepts `selectedOptions` and `selectedVariantId`. Both cart add and checkout return `400` when a required option is missing or no longer offered; for products with only plain `sizes`/`colors`, send `optionId` `size`/`color` with a `valueLabel` that matches the list. Cart update/remove can target the option signature; checkout/order item snapshots preserve readable selected option labels, variant ID/title, SKU, and variant-derived price/image. Checkout totals now calculate delivery from store settings (`deliveryFee` and `freeDeliveryThreshold`) instead of trusting a customer-submitted delivery fee. A completed `POST /api/checkout` emails the shopper an order confirmation and alerts the shop (`settings.storeEmail`, or the active owner accounts while that is empty or a placeholder) (needs SMTP; a failed email never fails the order). Any signed-in endpoint returns `503` (not `401`) when the database cannot be reached, so clients must keep the session and retry. `POST /api/checkout` returns `409` with the store's own message while `settings.isStoreActive` is `false` (orders paused) or `settings.maintenanceMode` is `true` (website closed). It returns `400` for `card` (no payment provider is connected, whatever `settings.onlinePaymentEnabled` says) and for `bank_transfer` unless `settings.bankTransferEnabled` is `true` and `settings.bankTransferDetails` (max 600 characters) is filled in. Guests: the bag and checkout endpoints work with or without an account. `POST /api/cart` without a bearer token starts a guest bag and returns `guestToken` (90 days); send it as the bearer token on `/api/cart` and `/api/checkout`. It is valid only in the store that issued it and on no other endpoint, and an unused guest bag deletes itself after 30 days. `POST /api/cart/merge` (signed-in customer; body `guestToken`) moves the guest bag into the account, limited to the stock left. `settings.guestCheckoutEnabled` (default `true`) set to `false` makes guest checkout answer `403`. Orders store `customer` (account id, or `null`) and `isGuest`. `/api/customers/me` returns orders placed by that account, plus older orders with its email, never guest orders; it no longer returns internal notes, tags or email-based statistics. Order tracking: public `POST /api/orders/track` (body `orderNumber`, `phone`; 15 requests per 10 minutes) returns status, `statusHistory`, `tracking`, items and total for orders of the last 180 days, never the name, address or email; a wrong number and a wrong phone give the same `404`. `PATCH /api/orders/:id/status` also accepts `tracking` (`courier`, `number`, `url`; http/https only), saves it even when the status stays the same, and emails the customer again if the order is already shipped. Tax: checkout uses the active tax rules only when `settings.taxEnabled` is `true` (default `false`). Both checkout endpoints use `city` and `paymentMethod` for this; the summary returns `cityNeeded` and `tax` (`lines` with `label`/`amount`/`included`, `added`, `byCity`, `byPayment`), and orders store `taxLines` and `taxTotal`. `inclusive` rules are shown but never added to a total. A rule for a province without a city is not applied, because checkout asks only for the city. `POST /api/tax/preview` (admin, settings view; body `subtotal`, optional `city`, `paymentMethod`) returns what checkout would charge, also while tax is off. `POST /api/tax/calculate` now needs an admin with settings view; the public `/api/tax/checkout-preview` never saves a log. Both return `includedTax` separately from `totalTax`. Public tax endpoints no longer return `notes`, `createdBy` or `updatedBy`. Delivery: both checkout endpoints accept `city`. A city in an active shipping zone pays that zone's `baseShippingFee` (free from the zone's `freeShippingThreshold`, or the Settings amount when it is 0); any other city pays `settings.deliveryFee`. When the store has active zones, `POST /api/checkout` returns `400` without `city`, for cash on delivery where the zone has `supportsCOD: false`, and outside `minOrderAmount`/`maxOrderAmount`. The city is added to the end of `shippingAddress`. The summary returns `delivery` (`cityNeeded`, `cashOnDelivery`, `estimatedDays`, `problem`, `cities`, ...). Optional `expectedTotal` makes checkout return `409` when the total is no longer the one shown. `POST /api/shipping/quote` (admin, settings view; body `city`, `subtotal`) returns what checkout would charge. The older `/api/shipping/calculate` and express delivery are not used by checkout. Public shipping endpoints no longer return `notes`, `courierPartner`, `createdBy` or `updatedBy`. `GET /api/analytics/onboarding` returns 13 setup steps with `required`, plus `requiredLeft`.

## P1: Reviews / Testimonials

**Module status:** Retest Required

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/reviews` | Public | `createReviewController` / `createReview` | Body: product, customer, rating, comment/testimonial fields (`status` and `isFeatured` are ignored) | Created review pending moderation | working |
| POST | `/api/reviews/staff` | Staff with marketing manage | `createStaffReviewController` / `createReview` | Same as `POST /api/reviews`; `isFeatured` is kept | Pending review in the store of the staff member | working |
| GET | `/api/reviews/of-order/:code` | Public; 60 per 10 minutes | `openRatingController` / `openRating` | Param: the code from a message, or `rateCode` of `POST /api/orders/track` | `firstName`, `items` (`product`, `name`, `slug`, `image`, `rating` given or 0), `noMessages`. 404 for a made-up code, or after a year | `verify day-messages` |
| POST | `/api/reviews/of-order/:code` | Public; 60 per 10 minutes | `rateProductController` / `rateProduct` | Body: `product`, `rating`; optional `comment`, `customerName` | Message only. A pending review with `isBuyer`; 409 for the second one about a product | `verify day-messages` |
| POST | `/api/reviews/of-order/:code/no-messages` | Public; 60 per 10 minutes | `sayNoToMessagesController` / `sayNoToMessages` | Param: the code | Message only. They get no more messages that they did not ask for | `verify day-messages` |
| GET | `/api/reviews/testimonials` | Public | `listPublicTestimonialsController` / `listPublicTestimonials` | Optional query: `limit` up to 12 | Approved and featured reviews for storefront testimonial sections; while none is featured, the newest approved ones with 4 or 5 stars and a text. A staff sign-in reads its own store. No reviewer emails | tested |
| GET | `/api/reviews/product/:productId` | Public | `listProductReviewsController` / `listProductReviews` | Param: product ObjectId; `page`, `limit` | Approved reviews only, with rating summary; no reviewer emails | working |
| GET | `/api/reviews` | Admin: `super_admin`, `store_admin` | `listReviewsController` / `listReviews` | Pagination query, optional `product`, `status` | Review list and pagination for admin moderation | working |
| GET | `/api/reviews/:id` | Admin: `super_admin`, `store_admin` | `getReviewController` / `getReviewById` | Param: review ObjectId | Review detail | working |
| PATCH | `/api/reviews/:id` | Admin: `super_admin`, `store_admin` | `updateReviewController` / `updateReview` | Param: review ObjectId; editable review fields except product/status | Updated review | working |
| PATCH | `/api/reviews/:id/status` | Admin: `super_admin`, `store_admin` | `updateReviewStatusController` / `updateReviewStatus` | Param: review ObjectId; body: `status` | Updated review status | working |
| DELETE | `/api/reviews/:id` | Admin: `super_admin`, `store_admin` | `deleteReviewController` / `deleteReview` | Param: review ObjectId | Deleted review | working |

## P1: Announcement Bar

**Module status:** Retest Required

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/cms/announcement-bar` | Public | `getPublicAnnouncementBarController` / announcement bar service | None | Public `settings` and active valid `items` sorted by display order, including close/position and badge fields. `{free_delivery}` in a message becomes `settings.freeDeliveryThreshold` (such as `Rs 5,000`); while that is `0` the message is left out | untested |
| GET | `/api/cms/announcement-bar/settings` | Admin: `super_admin`, `store_admin` | `getAnnouncementBarSettingsController` / announcement bar service | None | Current announcement bar settings; creates defaults when missing | untested |
| PATCH | `/api/cms/announcement-bar/settings` | Admin: `super_admin`, `store_admin` | `updateAnnouncementBarSettingsController` / announcement bar service | Body: announcement bar design/behavior settings, including `isFullWidth`, `showCloseButton`, `rememberClose`, and `position`. Only what is sent changes. `countdownEndDate` is a whole day in the store's time zone | Updated `settings` | untested |
| POST | `/api/cms/announcement-bar/settings/reset` | Admin: `super_admin`, `store_admin` | `resetAnnouncementBarSettingsController` / announcement bar service | None | Default `settings` | working |
| POST | `/api/cms/announcement-bar/items` | Admin: `super_admin`, `store_admin` | `createAnnouncementItemController` / announcement bar service | Body: message, icon, link, target, status, order, schedule, highlight, and badge fields | Created `item` | untested |
| GET | `/api/cms/announcement-bar/items` | Admin: `super_admin`, `store_admin` | `listAnnouncementItemsController` / announcement bar service | Optional query: `search`, `isActive` | All announcement `items` sorted by display order | working |
| GET | `/api/cms/announcement-bar/items/:id` | Admin: `super_admin`, `store_admin` | `getAnnouncementItemController` / announcement bar service | Param: announcement ObjectId | Single `item` | working |
| PATCH | `/api/cms/announcement-bar/items/:id` | Admin: `super_admin`, `store_admin` | `updateAnnouncementItemController` / announcement bar service | Param: announcement ObjectId; body: editable item fields including highlight and badge styling | Updated `item` | untested |
| PATCH | `/api/cms/announcement-bar/items/:id/status` | Admin: `super_admin`, `store_admin` | `updateAnnouncementItemStatusController` / announcement bar service | Param: announcement ObjectId; body: `isActive` | Updated item status | working |
| PATCH | `/api/cms/announcement-bar/items/reorder` | Admin: `super_admin`, `store_admin` | `reorderAnnouncementItemsController` / announcement bar service | Body: item IDs and new `sortOrder` values | Reordered `items` | working |
| DELETE | `/api/cms/announcement-bar/items/:id` | Admin: `super_admin`, `store_admin` | `deleteAnnouncementItemController` / announcement bar service | Param: announcement ObjectId | Deleted item | working |

## P1: Hero Section Builder

**Module status:** Ready for Postman Testing

**Contract note:** Home hero supports compatible professional builder fields including image ratio, hero size, crop mode, focal point, designed-banner display, image dimension metadata, mobile-specific copy, and same-tab/new-tab CTA targets. Existing saved hero records remain compatible through defaults.

**Text Over Image config version 2 (2026-10-31):** Two optional additions, so nothing saved earlier changes. `copy` holds words written separately for smaller screens: `{ tablet: {...}, mobile: {...} }`, each with any of `heading`, `highlight`, `description`, `primaryLabel`, `secondaryLabel` (plain text; a blank value means "use the words from the device above"). `responsive.base.showHighlight` (and the same key in the tablet/mobile overrides) shows or hides the highlighted words per device. The API accepts `schemaVersion` 1 or 2 and fills a missing `copy` / `showHighlight` with its default, so a draft saved before this change can still be published. `content.heading` and `content.description` may contain line breaks (`\n`); the storefront keeps them (a heading allows one break in a row, the supporting text two).

**Text Over Image layout (draft / publish):** The `background_image` layout is edited through a versioned configuration document (`schemaVersion: 2`, shape in `packages/shared/src/heroTextOverImage/types.ts`, validated strictly by `apps/api/src/validations/heroTextOverImage.validation.ts`). It is stored on the hero document as two separate copies — `textOverImage.draft` (editor only) and `textOverImage.published` (the only copy the public endpoint ever reads). Saving a draft never changes the public response; only `publish` does. Every write bumps `textOverImage.revision`; clients send the `expectedRevision` they loaded and a stale value returns `409`. Publishing also mirrors the compatible content (heading, copy, photos, button text/links, visibility, schedule) into the classic flat fields so the other four layouts, the schedule/device gates and any layout switch keep working. The public response gains `textOverImage` (the published config, or `null` when another layout is live or none was published); when it is `null` the storefront renders the classic fields exactly as before.

**Split layout (draft / publish):** The `split_layout` layout works the same way, through its own versioned document (`schemaVersion: 1`, shape in `packages/shared/src/heroSplit/types.ts`, validated strictly by `apps/api/src/validations/heroSplit.validation.ts`). A split is a row of 2 or 3 `panels`, each a `photo` or `words` panel with its own settings, plus `row` (frame, gap, and per-device `arrangement` / `ratio` / `height` / `stackOrder`), `advanced`, `visibility` and `schedule`; panel ids are unique within the config. It is stored as `split.draft` / `split.published` / `split.revision` on the hero document and follows the same rules as Text Over Image: a draft never reaches the public response, `publish` is the only write to `split.published`, a stale `expectedRevision` returns `409`, and a draft save leaves `updatedAt` alone. Both layouts go through one shared engine (`apps/api/src/services/heroLayoutDraft.service.ts`). Publishing additionally requires a photo in every photo panel, a heading in every words panel, and working button links, and mirrors the first photo and first words panel into the classic flat fields (`sideImage`, `sideImagePosition`, `imageAlt`, `imageFit`, heading/copy, button text/links/targets, visibility, schedule) without touching the classic background photos. The public response gains `split` (the published config, or `null` when another layout is live or none was published); while it is `null`, a Split hero renders from the classic fields exactly as it did before, so nothing changes for a store until its owner upgrades.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/cms/pages/:pageKey/sections/hero` | Admin: `super_admin`, `store_admin` | `getHeroSectionController` / hero section service | Param: `pageKey`; creates default `home/hero` config if missing | Full admin hero configuration | untested |
| PATCH | `/api/cms/pages/:pageKey/sections/hero` | Admin: `super_admin`, `store_admin` | `updateHeroSectionController` / hero section service | Param: `pageKey`; body: hero status, layout, content, media, image quality metadata, buttons/targets, mobile content, design, slider, schedule, SEO fields | Updated hero configuration | untested |
| GET | `/api/cms/public/pages/:pageKey/sections/hero` | Public | `getPublicHeroSectionController` / hero section service | Param: `pageKey`; schedule/status applied | Active public hero data only, including content, media, mobile content, buttons, design, slider, device visibility, `textOverImage` (published config or `null`), and `split` (published config or `null`) | working |
| GET | `/api/cms/pages/:pageKey/sections/hero/text-over-image` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `getTextOverImageController` / hero Text Over Image service | Param: `pageKey` | `{ draft, published, revision, draftSavedAt, publishedAt, hasUnpublishedChanges, liveLayout, isLive }` | untested |
| PUT | `/api/cms/pages/:pageKey/sections/hero/text-over-image/draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `saveTextOverImageDraftController` / hero Text Over Image service | Param: `pageKey`; body: `{ config, expectedRevision? }` (strict config validation; a draft may be incomplete). Does not touch `updatedAt` or the public site | Updated state (as GET); `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/text-over-image/publish` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `publishTextOverImageController` / hero Text Over Image service | Param: `pageKey`; body: `{ config?, expectedRevision? }` (omit `config` to publish the stored draft; publishing also requires a heading and working button links). Sets `heroStyle` to `background_image` | Updated state (as GET); `400` if unpublishable, `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/text-over-image/discard-draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `discardTextOverImageDraftController` / hero Text Over Image service | Param: `pageKey`; body: `{ expectedRevision? }` | Draft reset to the published copy (or `null` if never published) | untested |
| GET | `/api/cms/pages/:pageKey/sections/hero/text-over-image/history` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `listTextOverImageVersionsController` / hero Text Over Image service | Param: `pageKey` | Up to the last 15 published versions, newest first: `[{ id, publishedAt, publishedBy, isCurrent, config }]` | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/text-over-image/history/:versionId/restore` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `restoreTextOverImageVersionController` / hero Text Over Image service | Params: `pageKey`, `versionId`; body: `{ expectedRevision? }`. Loads the version into the **draft only**; the published copy and the public site are untouched | Updated state (as GET); `404` if the version is gone, `409` on stale revision | untested |
| GET | `/api/cms/pages/:pageKey/sections/hero/split` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `getSplitController` / hero Split service | Param: `pageKey` | `{ draft, published, revision, draftSavedAt, publishedAt, hasUnpublishedChanges, liveLayout, isLive }` | untested |
| PUT | `/api/cms/pages/:pageKey/sections/hero/split/draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `saveSplitDraftController` / hero Split service | Param: `pageKey`; body: `{ config, expectedRevision? }` (strict config validation: 2–3 panels, unique panel ids; a draft may be incomplete, e.g. no photo yet). Does not touch `updatedAt` or the public site | Updated state (as GET); `400` for an invalid config, `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/split/publish` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `publishSplitController` / hero Split service | Param: `pageKey`; body: `{ config?, expectedRevision? }` (omit `config` to publish the stored draft; publishing also requires a photo in every photo panel, a heading in every words panel, and working button links). Sets `heroStyle` to `split_layout` | Updated state (as GET); `400` if unpublishable (with per-field messages), `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/split/discard-draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `discardSplitDraftController` / hero Split service | Param: `pageKey`; body: `{ expectedRevision? }` | Draft reset to the published copy (or `null` if never published) | untested |
| GET | `/api/cms/pages/:pageKey/sections/hero/split/history` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `listSplitVersionsController` / hero Split service | Param: `pageKey` | Up to the last 15 published versions, newest first: `[{ id, publishedAt, publishedBy, isCurrent, config }]` | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/split/history/:versionId/restore` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `restoreSplitVersionController` / hero Split service | Params: `pageKey`, `versionId`; body: `{ expectedRevision? }`. Loads the version into the **draft only**; the published copy and the public site are untouched | Updated state (as GET); `404` if the version is gone, `409` on stale revision | untested |
| GET | `/api/cms/pages/:pageKey/sections/hero/banner` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `getBannerController` / hero Banner service | Param: `pageKey` | `{ draft, published, revision, draftSavedAt, publishedAt, hasUnpublishedChanges, liveLayout, isLive }` | untested |
| PUT | `/api/cms/pages/:pageKey/sections/hero/banner/draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `saveBannerDraftController` / hero Banner service | Param: `pageKey`; body: `{ config, expectedRevision? }` (strict config validation; a draft may be incomplete, e.g. no image yet). Does not touch `updatedAt` or the public site | Updated state (as GET); `400` for an invalid config, `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/banner/publish` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `publishBannerController` / hero Banner service | Param: `pageKey`; body: `{ config?, expectedRevision? }` (omit `config` to publish the stored draft; publishing also requires a desktop banner image and, if set, a valid link). Sets `heroStyle` to `designed_banner` | Updated state (as GET); `400` if unpublishable (with per-field messages), `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/banner/discard-draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `discardBannerDraftController` / hero Banner service | Param: `pageKey`; body: `{ expectedRevision? }` | Draft reset to the published copy (or `null` if never published) | untested |
| GET | `/api/cms/pages/:pageKey/sections/hero/banner/history` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `listBannerVersionsController` / hero Banner service | Param: `pageKey` | Up to the last 15 published versions, newest first: `[{ id, publishedAt, publishedBy, isCurrent, config }]` | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/banner/history/:versionId/restore` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `restoreBannerVersionController` / hero Banner service | Params: `pageKey`, `versionId`; body: `{ expectedRevision? }`. Loads the version into the **draft only**; the published copy and the public site are untouched | Updated state (as GET); `404` if the version is gone, `409` on stale revision | untested |
| GET | `/api/cms/pages/:pageKey/sections/hero/slider` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `getSliderController` / hero Slider service | Param: `pageKey` | `{ draft, published, revision, draftSavedAt, publishedAt, hasUnpublishedChanges, liveLayout, isLive }` | untested |
| PUT | `/api/cms/pages/:pageKey/sections/hero/slider/draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `saveSliderDraftController` / hero Slider service | Param: `pageKey`; body: `{ config, expectedRevision? }` (strict config validation; a draft may be incomplete, e.g. no image yet; each slide may also carry `startDate`/`endDate`, applied in the store timezone when the public hero is served). Does not touch `updatedAt` or the public site | Updated state (as GET); `400` for an invalid config, `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/slider/publish` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `publishSliderController` / hero Slider service | Param: `pageKey`; body: `{ config?, expectedRevision? }` (omit `config` to publish the stored draft; publishing also requires at least one turned-on slide, each with a desktop image and a valid link (if set); up to 8 slides. The public hero response exposes the published config as `bannerSlider`). Sets `heroStyle` to `slider` | Updated state (as GET); `400` if unpublishable (with per-field messages), `409` on stale revision | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/slider/discard-draft` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `discardSliderDraftController` / hero Slider service | Param: `pageKey`; body: `{ expectedRevision? }` | Draft reset to the published copy (or `null` if never published) | untested |
| GET | `/api/cms/pages/:pageKey/sections/hero/slider/history` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `listSliderVersionsController` / hero Slider service | Param: `pageKey` | Up to the last 15 published versions, newest first: `[{ id, publishedAt, publishedBy, isCurrent, config }]` | untested |
| POST | `/api/cms/pages/:pageKey/sections/hero/slider/history/:versionId/restore` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `restoreSliderVersionController` / hero Slider service | Params: `pageKey`, `versionId`; body: `{ expectedRevision? }`. Loads the version into the **draft only**; the published copy and the public site are untouched | Updated state (as GET); `404` if the version is gone, `409` on stale revision | untested |
| GET | `/api/cms/media/site-images` | Admin: `super_admin`, `store_admin` + `websiteBuilder.view` | `listSiteImagesController` / site images service | none | `{ images: [{ url, source }] }` — image URLs already used by this store's products, categories, collections, banners, page sections and heroes (store-scoped; no shared media library exists) | untested |
| POST | `/api/uploads/image` | Admin: `super_admin`, `store_admin` + `products.manage` (owner, manager) | `uploadImageController` | multipart `image` (JPG/PNG/WEBP, max 5 MB). Stored in the signed-in store's own Cloudinary folder `shoppilot/stores/:storeId/uploads` | `url`, `publicId`, `width`, `height`; `400` when the file is not really a JPG, PNG or WEBP photo, whatever its name says; `401` without a valid token, `403` for other roles | untested (route unit-tested; live Postman run pending) |
| POST | `/api/uploads/copy` | Admin: `super_admin`, `store_admin` + `products.manage` (owner, manager) | `copyImageController` | Body: `{ url }`, a public `http(s)` link of a photo. The photo service fetches it (this server never opens the link), makes it at most 2,400 px and keeps it in the store's own folder. For products that move in from another platform | `url`, `publicId`, `width`, `height`; `400` for anything that is not a public web address, `422` when this photo cannot be fetched, `503` when the photo service does not answer or is not set up | unit-tested with a stand-in for the photo service; refusals verified in CI (`verify move-in`) |

## P1: Navigation Builder

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/navigation` | Public; visitors and customers only get live content | `listNavigationItemsController` / navigation service | Pagination query, optional `location`, `isActive`, `parentId`, `search` | Navigation items and pagination | untested |
| GET | `/api/navigation/active` | Public | `listActiveNavigationItemsController` / navigation service | Query: optional `location` (`header` by default, `footer`; `mobile` is no longer shown, phones use `header`) | Active navigation items; the store shows `footer` ones under "Information" | untested |
| GET | `/api/navigation/:id` | Staff: `super_admin`, `store_admin` | `getNavigationItemByIdController` / navigation service | Param: navigation item ObjectId | Navigation item detail | untested |
| POST | `/api/navigation` | Admin: `super_admin`, `store_admin` | `createNavigationItemController` / navigation service | Body: label, location, link type/value including `dropdown`, `collection`, `category`, `product`, `page`, `custom`, parent, sort/status fields | Created navigation item | untested |
| PATCH | `/api/navigation/:id/status` | Admin: `super_admin`, `store_admin` | `updateNavigationItemStatusController` / navigation service | Param: navigation item ObjectId; body: `isActive` | Updated navigation item status | untested |
| PATCH | `/api/navigation/:id` | Admin: `super_admin`, `store_admin` | `updateNavigationItemController` / navigation service | Param: navigation item ObjectId; body: editable navigation fields | Updated navigation item | untested |
| DELETE | `/api/navigation/:id` | Admin: `super_admin`, `store_admin` | `deleteNavigationItemController` / navigation service | Param: navigation item ObjectId | Deleted navigation item | untested |

## P1: Page Sections

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/page-sections` | Public; visitors and customers only get live content | `listPageSectionsController` / page section service | Pagination query, optional `pageKey`, `type`, `isActive`, `search` | Page sections and pagination | untested |
| GET | `/api/page-sections/active` | Public | `listActivePageSectionsController` / page section service | Query: optional `pageKey` | Active page sections, and `savedTypes`: every section type saved for the page, hidden ones included. `linkedProducts` holds full, live products: the chosen ones in their order, or for a `product_grid` with `sale_products` or `category_products` up to 36 from the whole shop. A `product_tabs` section also has `tabs`: label, `categorySlug` and up to 8 products each; empty tabs are left out | route test |
| GET | `/api/page-sections/:id` | Staff: `super_admin`, `store_admin` | `getPageSectionByIdController` / page section service | Param: page section ObjectId | Page section detail | untested |
| POST | `/api/page-sections` | Admin: `super_admin`, `store_admin` | `createPageSectionController` / page section service | Body: page key, type, content, data source, links, layout, sort/status fields. `settings` is checked for `shop_look` (`ratio`, `points`: up to 8 of product, `x`, `y` in percent), `product_tabs` (`tabs`: 1 to 6 of label, `source`, `category`), `shop_videos` (`videos`: 1 to 12 of https `url`, product), `promise_line` (`items`: 1 to 8 of `text`, `icon`; `tone`, `speed`), `need_links` (`items`: 1 to 12 of `label`, `image`, `link`; `shape`), `before_after` (`before` and `after` photos, their labels, `note`, `ratio`), `story` (`side`, `tone`, `link`, up to 3 `facts` of `big`, `small`), `faqs` (`most`: 2 to 12, `topic`: a question category or empty) and `journal` (`most`: 2 to 6, `topic`: a topic of the articles or empty) | Created page section | validation test |
| PATCH | `/api/page-sections/reorder` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `reorderPageSectionsController` / page section service | Body: `pageKey`, `ids` (page section ObjectIds in the order to show, 1 to 100, each once). 404 when one is not a section of this page and store | All sections of the page in the new order | validation test, `verify owner-pages` |
| PATCH | `/api/page-sections/:id/status` | Admin: `super_admin`, `store_admin` | `updatePageSectionStatusController` / page section service | Param: page section ObjectId; body: `isActive` | Updated page section status | untested |
| PATCH | `/api/page-sections/:id` | Admin: `super_admin`, `store_admin` | `updatePageSectionController` / page section service | Param: page section ObjectId; body: editable section fields | Updated page section | untested |
| DELETE | `/api/page-sections/:id` | Admin: `super_admin`, `store_admin` | `deletePageSectionController` / page section service | Param: page section ObjectId | Deleted page section | untested |

## P1: Collections

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/collections` | Public; visitors and customers only get live content | `listCollectionsController` / collection service | Pagination query, optional `search`, `isActive`, `sourceType` | Collections and pagination. `coverImage` is the collection's own photo, or a photo of its newest product. The shop's team also gets `productCount` | tested |
| GET | `/api/collections/slug/:slug` | Public | `getCollectionBySlugController` / collection service | Param: collection slug; pagination query; optional `sort`, `search`, `minPrice`, `maxPrice`, `size`, `color`, `category`, `inStockOnly`, `onSale`, `tag`, `attribute` (as in the product list) | Collection with filtered/sorted products and pagination. Products chosen by hand come in the owner's order until `sort` asks for another one | working |
| GET | `/api/collections/:id` | Staff: `super_admin`, `store_admin` | `getCollectionController` / collection service | Param: collection ObjectId | Collection detail | untested |
| POST | `/api/collections` | Admin: `super_admin`, `store_admin` | `createCollectionController` / collection service | Body: collection page fields, source type, linked category/products/tags, filter rules, SEO fields, display settings | Created collection | untested |
| PATCH | `/api/collections/:id` | Admin: `super_admin`, `store_admin` | `updateCollectionController` / collection service | Param: collection ObjectId; body: editable collection page/source/filter/SEO/display fields | Updated collection | untested |
| DELETE | `/api/collections/:id` | Admin: `super_admin`, `store_admin` | `deleteCollectionController` / collection service | Param: collection ObjectId | Deleted collection | untested |

## P1: SEO

**Module status:** Ready for Postman Testing

Read by the storefront web server (`apps/storefront/server`) to build page titles, link previews, `robots.txt` and `sitemap.xml`. Tenant is resolved the same way as other public routes.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/seo/page` | Public. A signed-in owner gets their own store | `getSeoPageController` / SEO service | Query: `path` (required, starts with `/`, max 300) | `page`: found, movedTo, storeName, language, title, description, image, noindex, product, movedForGood. `movedTo` is where a short address such as `/sale` leads: the live collection, category or page of that name, else what the word means (`/products?sale=true`, `/products?sort=newest`, `/delivery`). A link in the form of the owner's old platform (`/product/x`, `/collections/y/products/x`, `/product-category/a/b`, `/shop`, `/my-account`) leads to our page of that name when it exists; `movedForGood` says that search engines may forget the old one (the store answers 301 instead of 302) | verified in CI (`verify move-in`) |
| GET | `/api/seo/product-feed` | Public | `getProductFeedController` / SEO service | None | `storeName`, `currency`, `isOpen` and every live product with its sizes, prices and stock. The storefront web server turns it into `/products-google.xml` and `/products-meta.xml` | working |
| GET | `/api/seo/sitemap` | Public | `getSitemapController` / SEO service | None | `entries`: path and updatedAt for public pages | untested |

## P1: Cart

A visitor needs no account: the first item starts a bag and gives a guest token. `optionSignature` tells two sizes of one product apart.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/cart` | Public: starts a guest bag; 120 per 10 minutes | `addProductToCartController` / `addProductToCart` | Body: `product`, `quantity`; optional `selectedOptions` (list; the buyer's own words have `optionId` `own.text` and the words in `valueLabel`), `selectedVariantId` | `cart`; for a new visitor also `guestToken`, which the browser sends back as its bearer token (201) | access test |
| POST | `/api/cart/together` | Public: starts a guest bag; 120 per 10 minutes, shared with `/api/cart` | `addSeveralToCartController` / `addToCart` | Body: `items` (1 to 12, each like the body of `/api/cart`) | `cart`; for a new visitor also `guestToken`. All products are added, or none | access test, `verify offers` |
| POST | `/api/cart/contact` | Shopper: a sign-in or the guest token of the bag | `rememberShopperController` / `rememberShopper` | Body: `customerPhone` (7 digits or more); optional `customerName`, `customerEmail` | `saved` (yes/no). Kept with the bag only when `bagRemindersEnabled` is on | access test, `verify left-bags` |
| POST | `/api/cart/open` | Public; 30 per 10 minutes | `openBagController` / `openBagByCode` | Body: `code` from the link in a message | `guestToken` of that bag; 404 when it is gone or older than 30 days | access test, `verify left-bags` |
| POST | `/api/cart/merge` | Shopper: a sign-in or the guest token of the bag | `mergeGuestCartController` / `mergeGuestCart` | Body: `guestToken` | `cart` | access test |
| GET | `/api/cart` | Shopper: a sign-in or the guest token of the bag | `getCartController` / `getCart` | None | `cart` | access test |
| DELETE | `/api/cart` | Shopper: a sign-in or the guest token of the bag | `clearCartController` / `clearCart` | None | `cart` | access test |
| PATCH | `/api/cart/:productId` | Shopper: a sign-in or the guest token of the bag | `updateCartItemQuantityController` / `updateCartItemQuantity` | Address: `productId`. Body: `quantity`; optional `optionSignature` | `cart` | access test |
| DELETE | `/api/cart/:productId` | Shopper: a sign-in or the guest token of the bag | `removeProductFromCartController` / `removeProductFromCart` | Address: `productId`. Query: optional `optionSignature` | `cart` | access test |

## P1: Checkout

Prices, stock, coupon, tax and delivery are always worked out by the API. `deliveryFee` in the body is ignored; send `expectedTotal` so that nobody pays another amount than they saw.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/checkout/summary` | Shopper: a sign-in or the guest token of the bag | `checkoutSummaryController` / `calculateCheckoutSummary` | Body: optional `couponCode`, `giftCodes` (up to 5 gift cards), `country` (else that of the shop), `region` (the state or its short name), `city`, `gift` (`wrap`, `message`), `customerEmail` and `customerPhone` (only to know whether it is a first order), `paymentMethod` (cash_on_delivery / bank_transfer / card), `deliveryFee` | `items`, `subtotal`, `deliveryFee`, `discount`, `discountLines`, `firstOrder` (`name`, `state`: ask / yes / no), `gift`, `couponCode`, `tax` (`lines`; `byRegion`: one of them is for a state; `waiting`: names of taxes that come on top once the state is there, not in the total yet), `totalAmount`, `credits` (each gift card: `code`, `end`, `amount` it pays, `left` on it), `toPay`, `cityNeeded`, `delivery` with `country`, `isAbroad`, `isSentTo` (false: the shop does not send there, `problem` says so), `countries` (all that it sends to, its own first), `cities`, and `address` (the fields an address has in the country that was asked for) | access test, `verify gift-cards`, `verify other-countries`, `verify london` |
| POST | `/api/checkout` | Shopper: a sign-in or the guest token of the bag; 20 per 10 minutes | `checkoutController` / `completeCheckout` | Body: `customerName`, `customerEmail`, `customerPhone`, `shippingAddress`, `paymentMethod` (cash_on_delivery / bank_transfer / card); `region`, `postcode`, `addressCode` (what the country of the parcel needs, else 400 with the names of the fields); optional `country` (else that of the shop; 400 when the shop does not send there, or the phone has no country code), `city`, `keepAddress` (in the account, for the next time), `deliveryNote` (for the courier, max 300), `couponCode`, `giftCodes`, `gift` (`wrap`: yes/no, `message` for the card: max 250), `expectedTotal`, `expectedToPay` (what gift cards leave; 409 when it is another amount), `deliveryFee` | `order` (201); with `card` also `payAt`, where the shopper pays (empty when the company did not answer) | access test, `verify card-door`, `verify gift-cards`, `verify addresses`, `verify other-countries` |

## P1: Coupons

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/coupons/validate` | Public; 30 per 10 minutes | `validateCouponController` / `validateCoupon` | Body: `code`, `orderAmount` | `code`, `discountType`, `discountValue`, `discountAmount`, `finalAmount` | access test |
| GET | `/api/coupons` | Store team: viewer, manager, owner | `listCouponsController` / `listCoupons` | Query: optional `page`, `limit`, `search`, `isActive` (true / false) | `coupons`, `pagination`, `summary` | access test |
| GET | `/api/coupons/:id` | Store team: viewer, manager, owner | `getCouponController` / `getCouponById` | Address: `id` | `coupon` | access test |
| POST | `/api/coupons` | Store team: manager, owner | `createCouponController` / `createCoupon` | Body: `code`, `title`, `discountType` (percentage / fixed), `discountValue`; optional `description`, `minimumOrderAmount`, `maximumDiscountAmount`, `usageLimit`, `startDate`, `endDate`, `isActive` (yes/no) | `coupon` (201) | access test |
| PATCH | `/api/coupons/:id` | Store team: manager, owner | `updateCouponController` / `updateCoupon` | Address: `id`. Body: optional `code`, `title`, `description`, `discountType` (percentage / fixed), `discountValue`, `minimumOrderAmount`, `maximumDiscountAmount`, `usageLimit`, `startDate`, `endDate`, `isActive` (yes/no) | `coupon` | access test |
| DELETE | `/api/coupons/:id` | Store team: manager, owner | `deleteCouponController` / `deleteCoupon` | Address: `id` | Message only | access test |

## P1: Sales

One sale on many products. While it runs, `discountPrice` of a product (and of its sizes) is what shoppers pay, so the store, the bag and checkout need no special rule. The prices the owner typed are kept in `sale` on the product, which only the store team gets. In `POST` and `PATCH /api/products`, `discountPrice` always means the owner's own price. A clock in the API starts and ends sales by their dates, once a minute.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/sales` | Store team: viewer, manager, owner | `listSalesController` / `listSales` | None | `sales` (newest 50) with `status` (running / scheduled / ended / off), `targetName`, `productCount` | access test, `verify sales` |
| GET | `/api/sales/offers` | Store team with marketing view | `getRealOffersController` / sale service | None | `offers`: `products` (biggest price cut in percent among live products, sizes and sets) and `codes` (biggest percent of a code that works today). The admin compares banners and messages with it | working |
| POST | `/api/sales/preview` | Store team: viewer, manager, owner | `previewSaleController` / `previewSale` | Body: `percent`; optional `scope`, `target` | `productCount`, `cheaperAlready`, `examples`. Changes nothing | access test, `verify sales` |
| POST | `/api/sales` | Store team: manager, owner | `createSaleController` / `createSale` | Body: `name`, `percent` (1 to 90); optional `scope` (all / category / collection), `target`, `startDate`, `endDate`, `isActive` (yes/no) | `sale` (201) | access test, `verify sales` |
| PATCH | `/api/sales/:id` | Store team: manager, owner | `updateSaleController` / `updateSale` | Address: `id`. Body: optional `name`, `percent` (1 to 90), `scope` (all / category / collection), `target` (the category or collection), `startDate`, `endDate`, `isActive` (yes/no) | `sale` | access test, `verify sales` |
| DELETE | `/api/sales/:id` | Store team: manager, owner | `deleteSaleController` / `deleteSale` | Address: `id` | Message only. The old prices come back first | access test, `verify sales` |

## P1: Offers

Four kinds, all able to run together. A `set` costs less than its products one by one (`percent`, or its own `price`). `more` is "buy 2, get 1 free": in each group of `buy` + `free` pieces the cheapest cost `percent` less. A `gift` is one product without sizes that is free from `amount`. `first` takes `percent` or `amount` off the first order of an email or phone; there is one of these at a time.

Each piece counts for one offer, the best one first. Then comes the first order, then a code, each on what is left. Products stay normal products in the bag, so sizes, stock and returns work as always; a free gift is one more item for 0 that leaves the stock too. Every answer with a `cart` has `offers` (`offer`, `label`, `amount`), `discount`, `total`, `freeGift` and `hints` (what is nearly reached). At checkout, on the order and on the invoice the same lines are in `discountLines`, together with the code. `/api/products/slug/:slug` also answers with the `sets` and `offers` of that product.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/offers` | Store team: viewer, manager, owner | `listOffersController` / `listOffers` | None | `offers` (newest 100) with `status` (running / scheduled / ended / off), `products`, `missing` (deleted ones), `categoryName`, and for a set `apart`, `together` | access test, `verify offers` |
| GET | `/api/offers/sets` | Public | `getLiveSetsController` / `getLiveSets` | None | `sets` that can be bought now, with their products | access test, `verify offers` |
| POST | `/api/offers` | Store team: manager, owner | `createOfferController` / `createOffer` | Body: `kind` (set / more / gift / first), `name`, and for a set `products` (2 to 6) with `percent` (1 to 90) or `price` (for the cheapest sizes; a dearer size adds its difference); for more `buy`, `free`, `percent` (100 is free), `scope` (all / category / products) with `category` or `products`; for a gift `amount` and one product; for first `percent` or `amount`. Optional `startDate`, `endDate`, `isActive` (yes/no) | `offer` (201). 400 when it makes no sense, such as a set that saves nothing; 409 for a second first-order offer | access test, `verify offers` |
| PATCH | `/api/offers/:id` | Store team: manager, owner | `updateOfferController` / `updateOffer` | Address: `id`. Body: any of the fields above except `kind`; fields that the kind does not use are emptied | `offer` | access test, `verify offers` |
| DELETE | `/api/offers/:id` | Store team: manager, owner | `deleteOfferController` / `deleteOffer` | Address: `id` | Message only. Old orders keep their price | access test, `verify offers` |

## P1: Bags Left Behind

Somebody who wrote their phone number at the checkout and did not order within an hour. Only when the owner switched it on (`bagRemindersEnabled` in the settings); the checkout then says so under the phone number. A bag is written about once, and after 30 days the number is forgotten. People who ordered meanwhile, also from another device, are left out.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/left-bags` | Store team: viewer, manager, owner | `listLeftBagsController` / `listLeftBags` | Query: optional `folder` (open / written) | `isEnabled`, `folders` (counts), `broughtBack` (`orders`, `total` of the last 30 days that came after a message), `bags` (newest 100) with `code` for the link `/cart?bag=code` | access test, `verify left-bags` |
| POST | `/api/left-bags/:id/written` | Store team: manager, owner | `markBagWrittenController` / `markBagWritten` | Address: `id`. Body: optional `written` (yes/no, yes at first) | Message only. 409 when somebody wrote already | access test, `verify left-bags` |
| DELETE | `/api/left-bags/:id` | Store team: manager, owner | `forgetBagContactController` / `forgetBagContact` | Address: `id` | Message only. The number is forgotten, the bag stays | access test, `verify left-bags` |
| GET | `/api/day-messages` | Store team: viewer, manager, owner | `listDayMessagesController` / `listDayMessages` | Query: optional `folder` (open / written) | `rules`, `folders` (counts), `reviewsBack` (reviews of the last 30 days that came from the link), `runningOut` (products with `lastsDays`), `messages` (`order`, `kind`: refill / thanks / review, the customer, `items`, `rateCode`, `number`, `emptyOn`). One for each person, a quiet week after each, nobody who said no | access test, `verify day-messages` |
| POST | `/api/day-messages/:id/written` | Store team: manager, owner | `markDayMessageController` / `markDayMessage` | Address: the order. Body: `kind`; `products` for refill; optional `written` (yes at first), `isSkipped` (not this time) | Message only. 409 when somebody wrote already | access test, `verify day-messages` |
| POST | `/api/day-messages/:id/no-messages` | Store team: manager, owner | `customerSaidNoController` / `customerSaidNo` | Address: the order | Message only. Left bags leave this person alone too. `PATCH /api/customers/email/:email` with `noMessages: false` allows it again | access test, `verify day-messages` |

## P1: Find The Right One

A few questions that lead a shopper to products, or to a routine with one product for each step. The owner writes them; what an answer stands for (a detail such as `skin-type`, a category, a size, a colour, a highest price) never leaves the server. Categories, sizes and prices have to be right. A product that says something else about a detail is left out, and one that fits more answers comes first. Only products in stock.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/finder` | Public | `getFinderController` / `getFinder` | None | `finder`: `title`, `text`, `result` (products / routine) and `questions` with their answers, or null | access test, `verify finder` |
| GET | `/api/finder/products` | Public | `findProductsController` / `findProducts` | Query: optional `answers`, such as `0.1_2.0-3` (question 0 with answer 1, question 2 with two answers) | `found` (up to 8): `product`, `reasons`, and `label` of the step in a routine. 404 without questions | access test, `verify finder` |
| GET | `/api/finder/edit` | Store team: viewer, manager, owner | `getFinderForTeamController` / `getFinderForTeam` | None | `finder` with everything, also a hidden one, or null | access test, `verify finder` |
| PUT | `/api/finder` | Store team: manager, owner | `saveFinderController` / `saveFinder` | Body: `title`, `questions` (1 to 8: `text`, `isMany`, `answers` with `label` and `fits`); optional `text`, `result`, `steps` (`label`, `category`; needed for a routine), `isActive` (yes/no) | `finder` | access test, `verify finder` |

## P1: Second Language

The owner chooses a second language in the settings (`language`, `secondLanguage`), and shoppers read the shop at `/ur/...` or `/ar/...`. What the shop itself says is in the storefront. These addresses are for the owner's own texts: names, descriptions, pages, menus. A translation belongs to the text and not to one product, so "Cotton" is written once, and a text that changes asks for a new one.

**Every public address takes `_lang`** (`ur`, `ar`, `en`). The data stays as it is, and the answer brings `words` along: each of its texts that the owner has translated, with the translation. Search also finds products by words in that language, and `/api/seo/page` gives its title and description in it.

An order placed in the second language keeps it in `language` (empty for the first one). Every email about the order, and the link to reset a password, follows it. The names on the order stay in the first language, for the owner.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/translations/summary` | Store team: viewer, manager, owner | `getTranslationSummaryController` / `getTranslationSummary` | None | `first`, `language` (the second one, or null), `isAiReady`, `total` and `done` (each text once), `kinds` (`kind`, `total`, `done`; the same text can be in two of them) | access test, `verify translations` |
| GET | `/api/translations` | Store team: viewer, manager, owner | `listTranslationsController` / `listTranslations` | Query: `kind` (home / menu / products / groups / pages / questions / offers / shop); optional `show` (missing / done / all), `search`, `page`, `limit` (up to 200) | `language`, `items` (`key`, `where`, `field`, `source`, `text`, `by`: hand / file / ai), `pagination`. 400 without a second language | access test, `verify translations` |
| PUT | `/api/translations` | Store team: manager, owner | `saveTranslationsController` / `saveTranslations` | Body: `items` (up to 200: `source`, `text`; an empty text takes the translation away); optional `by` (hand / file) | `saved` | access test, `verify translations` |
| POST | `/api/translations/write` | Store team: manager, owner | `writeTranslationsController` / `writeMissingTranslations` | Body: optional `kind`. Needs `ANTHROPIC_API_KEY` | `written`, `left`. The assistant writes up to 40 missing texts for each call, and never changes one that is there | access test, unit tests |

## P1: Wishlist

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/wishlist` | Signed in, any role | `addProductToWishlistController` / `addProductToWishlist` | Body: `product` | `wishlistItem` (201) | access test |
| POST | `/api/wishlist/merge` | Signed in, any role | `mergeWishlistController` / `mergeIntoWishlist` | Body: `products` (up to 100 ids) | `wishlist`, `total`. Joins what was saved before signing in; products that are gone or already saved are passed over | tested |
| GET | `/api/wishlist` | Signed in, any role | `getWishlistController` / `getWishlist` | None | `wishlist`, `total`. Only products that are live today | tested |
| DELETE | `/api/wishlist` | Signed in, any role | `clearWishlistController` / `clearWishlist` | None | Message only | access test |
| DELETE | `/api/wishlist/:productId` | Signed in, any role | `removeProductFromWishlistController` / `removeProductFromWishlist` | Address: `productId` | Message only | access test |

## P1: CMS - Banners

API only. The store does not show banners by themselves; older home page sections can still borrow one.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/banners` | Public | `listBannersController` / `listBanners` | Query: optional `page`, `limit`, `search`, `type` (hero / promotional / sale / category / announcement / cta), `position` (homepage_hero / homepage_top / homepage_middle / homepage_bottom / category_page / product_page / global_top / global_bottom), `isActive` (true / false), `sortBy` (createdAt / updatedAt / title / sortOrder), `sortOrder` (asc / desc) | `banners`, `pagination` | access test |
| GET | `/api/banners/active` | Public | `listActiveBannersController` / `listActiveBanners` | Query: optional `type` (hero / promotional / sale / category / announcement / cta), `position` (homepage_hero / homepage_top / homepage_middle / homepage_bottom / category_page / product_page / global_top / global_bottom), `page` | `banners` | access test |
| GET | `/api/banners/:id` | Store team: every role | `getBannerByIdController` / `getBannerById` | Address: `id` | `banner` | access test |
| POST | `/api/banners` | Store team: manager, owner | `createBannerController` / `createBanner` | Body: `title`, `image`, `type` (hero / promotional / sale / category / announcement / cta), `position` (homepage_hero / homepage_top / homepage_middle / homepage_bottom / category_page / product_page / global_top / global_bottom); optional `subtitle`, `description`, `imagePublicId`, `mobileImage`, `mobileImagePublicId`, `buttonText`, `buttonLink`, `secondaryButtonText`, `secondaryButtonLink`, `page`, `linkedProduct`, `linkedCategory`, `isActive` (yes/no), `sortOrder`, `startDate`, `endDate`, `textColor`, `backgroundColor`, `overlayColor`, `overlayOpacity` | `banner` (201) | access test |
| PATCH | `/api/banners/:id/status` | Store team: manager, owner | `updateBannerStatusController` / `updateBannerStatus` | Address: `id`. Body: `isActive` (yes/no) | `banner` | access test |
| PATCH | `/api/banners/:id` | Store team: manager, owner | `updateBannerController` / `updateBanner` | Address: `id`. Body: optional `title`, `subtitle`, `description`, `image`, `imagePublicId`, `mobileImage`, `mobileImagePublicId`, `buttonText`, `buttonLink`, `secondaryButtonText`, `secondaryButtonLink`, `type` (hero / promotional / sale / category / announcement / cta), `position` (homepage_hero / homepage_top / homepage_middle / homepage_bottom / category_page / product_page / global_top / global_bottom), `page`, `linkedProduct`, `linkedCategory`, `isActive` (yes/no), `sortOrder`, `startDate`, `endDate`, `textColor`, `backgroundColor`, `overlayColor`, `overlayOpacity` | `banner` | access test |
| DELETE | `/api/banners/:id` | Store team: manager, owner | `deleteBannerController` / `deleteBanner` | Address: `id` | Message only | access test |

## P1: CMS - Pages

Visitors only get published pages.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/pages` | Public | `listPagesController` / `listPages` | Query: optional `page`, `limit`, `search`, `status` (draft / published / archived), `isFeatured` (true / false), `sortBy` (createdAt / updatedAt / title / sortOrder), `sortOrder` (asc / desc) | `pages`, `pagination` | access test |
| GET | `/api/pages/slug/:slug` | Public | `getPageBySlugController` / `getPageBySlug` | Address: `slug` | `page` | access test |
| GET | `/api/pages/:id` | Store team: every role | `getPageByIdController` / `getPageById` | Address: `id` | `page` | access test |
| POST | `/api/pages` | Store team: manager, owner | `createPageController` / `createPage` | Body: `title`, `slug`, `content`; optional `excerpt`, `featuredImage`, `featuredImagePublicId`, `metaTitle`, `metaDescription`, `metaKeywords` (list), `ogImage`, `ogImagePublicId`, `status` (draft / published / archived), `isFeatured` (yes/no), `sortOrder` | `page` (201) | access test |
| PATCH | `/api/pages/:id/status` | Store team: manager, owner | `updatePageStatusController` / `updatePageStatus` | Address: `id`. Body: `status` (draft / published / archived) | `page` | access test |
| PATCH | `/api/pages/:id` | Store team: manager, owner | `updatePageController` / `updatePage` | Address: `id`. Body: optional `title`, `slug`, `excerpt`, `content`, `featuredImage`, `featuredImagePublicId`, `metaTitle`, `metaDescription`, `metaKeywords` (list), `ogImage`, `ogImagePublicId`, `status` (draft / published / archived), `isFeatured` (yes/no), `sortOrder` | `page` | access test |
| DELETE | `/api/pages/:id` | Store team: manager, owner | `deletePageController` / `deletePage` | Address: `id` | Message only | access test |

## P1: CMS - Journal

Articles of a shop, each with the products it talks about. Visitors only get articles that are published and whose day has come. An article that is published without a day comes out at once.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/articles` | Public | `listArticlesController` / `listArticles` | Query: optional `page`, `limit`, `search`, `topic`, `product` (id), `status` (draft / published, staff only), `live` (true: only what shoppers see) | `articles` (without their text), `topics`, `pagination` | `verify journal` |
| GET | `/api/articles/slug/:slug` | Public | `getLiveArticleController` / `getLiveArticle` | Address: `slug` | `article` with its live `products`, and `more`: up to 3 others, the same topic first | `verify journal` |
| GET | `/api/articles/:id` | Store team: every role | `getArticleController` / `getArticle` | Address: `id` | `article`, also when it is hidden | access test |
| POST | `/api/articles` | Store team: manager, owner | `createArticleController` / `createArticle` | Body: `title`, `slug`, `content` (up to 20,000 letters, with `## `, `- `, `1. `, `> `, `![what it shows](address)` for a photo and `[words](/address)` for a link); optional `excerpt`, `photo`, `topic`, `author`, `products` (up to 12 ids, in order), `metaTitle`, `metaDescription`, `ogImage`, `status` (draft / published), `publishedAt` (a day; it begins at midnight of the shop) | `article` | `verify journal` |
| PATCH | `/api/articles/:id` | Store team: manager, owner | `updateArticleController` / `updateArticle` | Address: `id`. Body: at least one field of the row above. `publishedAt: null` takes the day away | `article` | `verify journal` |
| DELETE | `/api/articles/:id` | Store team: manager, owner | `deleteArticleController` / `deleteArticle` | Address: `id` | Message only | `verify journal` |

## P1: CMS - FAQs

Visitors only get active questions.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/faqs` | Public | `listFAQsController` / `listFAQs` | Query: optional `page`, `limit`, `search`, `category` (general / orders / shipping / returns / payments / products / account / technical / other), `isActive` (true / false), `isFeatured` (true / false), `sortBy` (createdAt / updatedAt / question / sortOrder), `sortOrder` (asc / desc) | `faqs`, `pagination` | access test |
| GET | `/api/faqs/active` | Public | `listActiveFAQsController` / `listActiveFAQs` | Query: optional `category` (general / orders / shipping / returns / payments / products / account / technical / other), `isFeatured` (true / false), `limit` | `faqs` | access test |
| GET | `/api/faqs/:id` | Store team: every role | `getFAQByIdController` / `getFAQById` | Address: `id` | `faq` | access test |
| POST | `/api/faqs` | Store team: manager, owner | `createFAQController` / `createFAQ` | Body: `question`, `answer`; optional `slug`, `category` (general / orders / shipping / returns / payments / products / account / technical / other), `tags` (list), `isActive` (yes/no), `isFeatured` (yes/no), `sortOrder` | `faq` (201) | access test |
| PATCH | `/api/faqs/:id/status` | Store team: manager, owner | `updateFAQStatusController` / `updateFAQStatus` | Address: `id`. Body: `isActive` (yes/no) | `faq` | access test |
| PATCH | `/api/faqs/:id` | Store team: manager, owner | `updateFAQController` / `updateFAQ` | Address: `id`. Body: optional `question`, `answer`, `slug`, `category` (general / orders / shipping / returns / payments / products / account / technical / other), `tags` (list), `isActive` (yes/no), `isFeatured` (yes/no), `sortOrder` | `faq` | access test |
| DELETE | `/api/faqs/:id` | Store team: manager, owner | `deleteFAQController` / `deleteFAQ` | Address: `id` | Message only | access test |

## P1: Newsletter

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/newsletter/subscribe` | Public; 10 per 10 minutes | `subscribeNewsletterController` / `subscribeNewsletter` | Body: `email`; optional `name`, `phone`, `source` (website_footer / popup / checkout / account / admin / other), `interests` (list), `tags` (list), `acceptsMarketing` (yes/no) | `subscriber` (201) | access test |
| PATCH | `/api/newsletter/unsubscribe` | Public; 10 per 10 minutes | `unsubscribeNewsletterController` / `unsubscribeNewsletter` | Body: `email`; optional `unsubscribeReason` | Message only | access test |
| GET | `/api/newsletter/subscribers/active` | Store team: viewer, manager, owner | `listActiveSubscribersController` / `listActiveSubscribers` | Query: optional `limit` (up to 10,000: the whole list to download), `source` (website_footer / popup / checkout / account / admin / other), `search` | `subscribers` with only `email`, `name`, `phone` and the dates | access test |
| POST | `/api/newsletter/subscribers` | Store team: manager, owner | `addSubscriberController` / `subscribeNewsletter` | Body: `email`; optional `name`, `phone`, `interests` (list), `tags` (list). The source is always `admin` | `subscriber` (201) | access test, `verify messages` |
| GET | `/api/newsletter/subscribers` | Store team: viewer, manager, owner | `listSubscribersController` / `listSubscribers` | Query: optional `page`, `limit`, `search`, `status` (subscribed / unsubscribed / blocked), `source` (website_footer / popup / checkout / account / admin / other), `acceptsMarketing` (true / false), `sortBy` (createdAt / updatedAt / email / subscribedAt), `sortOrder` (asc / desc) | `subscribers`, `counts` (of the whole list), `pagination` | access test |
| GET | `/api/newsletter/subscribers/:id` | Store team: viewer, manager, owner | `getSubscriberByIdController` / `getSubscriberById` | Address: `id` | `subscriber` | access test |
| PATCH | `/api/newsletter/subscribers/:id/status` | Store team: manager, owner | `updateSubscriberStatusController` / `updateSubscriberStatus` | Address: `id`. Body: `status` (subscribed / unsubscribed / blocked); optional `unsubscribeReason`, `acceptsMarketing` (yes/no) | `subscriber` | access test |
| PATCH | `/api/newsletter/subscribers/:id` | Store team: manager, owner | `updateSubscriberController` / `updateSubscriber` | Address: `id`. Body: optional `name`, `phone`, `source` (website_footer / popup / checkout / account / admin / other), `interests` (list), `tags` (list), `acceptsMarketing` (yes/no) | `subscriber` | access test |
| DELETE | `/api/newsletter/subscribers/:id` | Store team: manager, owner | `deleteSubscriberController` / `deleteSubscriber` | Address: `id` | Message only | access test |

## P1: Contact

Staff may read and answer messages. Deleting needs a manager or the owner.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/contact/messages` | Public; 8 per 10 minutes | `createContactMessageController` / `createContactMessage` | Body: `name`, `email`, `subject`, `message`; optional `phone`, `type` (contact / support / complaint / inquiry / bulk_order / return_request / refund_request / order_issue / product_question / other), `category` (general / orders / shipping / returns / refunds / payments / products / technical / partnership / other), `priority` (low / normal / high / urgent), `orderId`, `productId`, `source` (website_contact_form / product_page / order_page / checkout_page / footer / admin / other) | `message` (201) | access test |
| GET | `/api/contact/messages` | Store team: every role | `listContactMessagesController` / `listContactMessages` | Query: optional `page`, `limit`, `search` (a phone number however it is written), `folder` (open / answered / spam), `status` (new / read / in_progress / replied / resolved / closed / spam), `priority` (low / normal / high / urgent), `type` (contact / support / complaint / inquiry / bulk_order / return_request / refund_request / order_issue / product_question / other), `category` (general / orders / shipping / returns / refunds / payments / products / technical / partnership / other), `isRead` (true / false), `assignedTo`, `source` (website_contact_form / product_page / order_page / checkout_page / footer / admin / other), `sortBy` (createdAt / updatedAt / subject / priority / status), `sortOrder` (asc / desc), `dateFrom`, `dateTo` | `messages`, `pagination`, `summary` with `open`, `answered`, `spam` and `unread` | access test |
| PATCH | `/api/contact/messages/:id/read` | Store team: staff, manager, owner | `markContactMessageAsReadController` / `markContactMessageAsRead` | Address: `id`. Body: optional `isRead` (yes/no) | `message` | access test |
| PATCH | `/api/contact/messages/:id/status` | Store team: staff, manager, owner | `updateContactMessageStatusController` / `updateContactMessageStatus` | Address: `id`. Body: `status` (new / read / in_progress / replied / resolved / closed / spam) | `message` | access test |
| PATCH | `/api/contact/messages/:id/priority` | Store team: staff, manager, owner | `updateContactMessagePriorityController` / `updateContactMessagePriority` | Address: `id`. Body: `priority` (low / normal / high / urgent) | `message` | access test |
| PATCH | `/api/contact/messages/:id/assign` | Store team: staff, manager, owner | `assignContactMessageController` / `assignContactMessage` | Address: `id`. Body: optional `assignedTo` | `message` | access test |
| GET | `/api/contact/messages/:id` | Store team: every role | `getContactMessageByIdController` / `getContactMessageById` | Address: `id` | `message` | access test |
| PATCH | `/api/contact/messages/:id` | Store team: staff, manager, owner | `updateContactMessageController` / `updateContactMessage` | Address: `id`. Body: optional `subject`, `category` (general / orders / shipping / returns / refunds / payments / products / technical / partnership / other), `type` (contact / support / complaint / inquiry / bulk_order / return_request / refund_request / order_issue / product_question / other), `adminNotes`, `responseMessage`, `assignedTo` | `message` | access test |
| DELETE | `/api/contact/messages/:id` | Store team: manager, owner | `deleteContactMessageController` / `deleteContactMessage` | Address: `id` | Message only | access test |

## P1: Shipping

The checkout works out delivery itself. `quote` is the admin's "try a city" box and uses the same rules.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/shipping/zones/active` | Public | `listActiveShippingZonesController` / `listActiveShippingZones` | Query: optional `city`, `country`, `province` | `zones`: each for `cities` at home, or for other `countries` | access test, `verify other-countries` |
| POST | `/api/shipping/check-availability` | Public | `checkDeliveryAvailabilityController` / `checkDeliveryAvailability` | Body: `city`; optional `postalCode`, `country` | `available`, `zone`, ways to pay, `estimatedDeliveryDays` | access test |
| POST | `/api/shipping/calculate` | Public | `calculateShippingFeeController` / `calculateShippingFee` | Body: `city`, `subtotal`, `paymentMethod` (cod / online); optional `postalCode`, `country`, `deliveryType` (standard / express) | `zone`, `shippingFee`, `isFreeShipping`, `remainingForFreeShipping`, delivery days | access test |
| GET | `/api/shipping/city/:city` | Public | `getShippingZoneByCityController` / `getShippingZoneByCity` | Address: `city` | `zone` | access test |
| POST | `/api/shipping/quote` | Store team: manager, owner | `quoteShippingController` / `quoteShipping` | Body: `subtotal`, and `city` or `country` | `quote` | access test |
| POST | `/api/shipping/zones` | Store team: manager, owner | `createShippingZoneController` / `createShippingZone` | Body: `name`, `baseShippingFee`, and either `cities` (list, at home) or `countries` (list, as in the GET; not the shop's own. There is no cash on delivery there unless `supportsCOD` says so, and only its own `freeShippingThreshold` counts); optional `slug`, `description`, `country`, `province`, `postalCodes` (list), `freeShippingThreshold`, `expressShippingFee`, `estimatedDeliveryDays`, `minDeliveryDays`, `maxDeliveryDays`, `supportsCOD` (yes/no), `supportsOnlinePayment` (yes/no), `supportsExpressDelivery` (yes/no), `expressDeliveryDays`, `minOrderAmount`, `maxOrderAmount`, `isActive` (yes/no), `sortOrder`, `courierPartner`, `notes` | `zone` (201); 409 when a place is already in another active zone | access test, `verify other-countries` |
| GET | `/api/shipping/zones` | Store team: manager, owner | `listShippingZonesController` / `listShippingZones` | Query: optional `page`, `limit`, `search`, `country`, `province`, `city`, `isActive` (true / false), `supportsCOD` (true / false), `supportsExpressDelivery` (true / false), `sortBy` (createdAt / updatedAt / name / sortOrder / baseShippingFee), `sortOrder` (asc / desc) | `zones`, `pagination`, `summary`, `countries` (the other ones that can be chosen) | access test, `verify other-countries` |
| PATCH | `/api/shipping/zones/:id/status` | Store team: manager, owner | `updateShippingZoneStatusController` / `updateShippingZoneStatus` | Address: `id`. Body: `isActive` (yes/no) | `zone` | access test |
| GET | `/api/shipping/zones/:id` | Store team: manager, owner | `getShippingZoneByIdController` / `getShippingZoneById` | Address: `id` | `zone` | access test |
| PATCH | `/api/shipping/zones/:id` | Store team: manager, owner | `updateShippingZoneController` / `updateShippingZone` | Address: `id`. Body: optional `name`, `slug`, `description`, `country`, `province`, `cities` (list), `countries` (list), `postalCodes` (list), `baseShippingFee`, `freeShippingThreshold`, `expressShippingFee`, `estimatedDeliveryDays`, `minDeliveryDays`, `maxDeliveryDays`, `supportsCOD` (yes/no), `supportsOnlinePayment` (yes/no), `supportsExpressDelivery` (yes/no), `expressDeliveryDays`, `minOrderAmount`, `maxOrderAmount`, `isActive` (yes/no), `sortOrder`, `courierPartner`, `notes` | `zone` | access test |
| DELETE | `/api/shipping/zones/:id` | Store team: manager, owner | `deleteShippingZoneController` / `deleteShippingZone` | Address: `id` | Message only | access test |

## P1: Tax

`preview` is the admin's "try an order" box and uses the same rules as the checkout.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/tax/rules/active` | Public | `listActiveTaxRulesController` / `listActiveTaxRules` | Query: optional `country`, `province`, `city`, `ruleType` (tax / vat / gst / sales_tax / service_fee / platform_fee / processing_fee / environmental_fee / other_fee), `appliesTo` (order / shipping / products / specific_products / categories / payment_method / customer_type) | `rules` | access test |
| POST | `/api/tax/calculate` | Store team: manager, owner | `calculateTaxController` / `calculateTaxAndFees` | Body: `subtotal`; optional `shippingFee`, `discountAmount`, `currency`, `country`, `province`, `city`, `customerType` (guest / registered / wholesale / business / tax_exempt / other), `paymentMethod` (cod / online / card / bank_transfer / wallet / other), `shippingMethod` (standard / express / pickup / other), `items` (list), `saveLog` (yes/no), `orderId`, `cartId`, `userId`, `sessionId` | Tax and fee lines with their totals | access test |
| POST | `/api/tax/checkout-preview` | Public | `checkoutPreviewController` / `calculateTaxAndFees` | Body: `subtotal`; optional `shippingFee`, `discountAmount`, `currency`, `country`, `province`, `city`, `customerType` (guest / registered / wholesale / business / tax_exempt / other), `paymentMethod` (cod / online / card / bank_transfer / wallet / other), `shippingMethod` (standard / express / pickup / other), `items` (list), `saveLog` (yes/no), `orderId`, `cartId`, `userId`, `sessionId` | Tax and fee lines with their totals | access test |
| POST | `/api/tax/preview` | Store team: manager, owner | `previewTaxController` / `previewCheckoutTax` | Body: `subtotal`; optional `country`, `region`, `city`, `paymentMethod` (cash_on_delivery / bank_transfer) | `quote` with `lines`, `waiting` (taxes that need the state) and `total` | access test |
| GET | `/api/tax/summary` | Store team: manager, owner | `getTaxSummaryController` / `getTaxSummary` | None | `summary` (numbers of rules), `recentLogs` | access test |
| POST | `/api/tax/rules` | Store team: manager, owner | `createTaxRuleController` / `createTaxRule` | Body: `name`, `ruleType` (tax / vat / gst / sales_tax / service_fee / platform_fee / processing_fee / environmental_fee / other_fee); optional `slug`, `description`, `taxType` (percentage / fixed), `feeType` (tax / fee), `rate`, `fixedAmount`, `calculationType` (percentage / fixed), `priceMode` (exclusive / inclusive), `country`, `province`, `city`, `postalCodes` (list), `appliesTo` (order / shipping / products / specific_products / categories / payment_method / customer_type), `productCategories` (list), `productIds` (list), `customerTypes` (list), `paymentMethods` (list), `shippingMethods` (list), `minOrderAmount`, `maxOrderAmount`, `isCompound` (yes/no), `compoundOn` (list), `priority`, `isDefault` (yes/no), `startsAt`, `endsAt`, `label`, `displayOnInvoice` (yes/no), `displayOnCheckout` (yes/no), `isActive` (yes/no), `sortOrder`, `notes` | `rule` (201) | access test |
| GET | `/api/tax/rules` | Store team: manager, owner | `listTaxRulesController` / `listTaxRules` | Query: optional `page`, `limit`, `search`, `ruleType` (tax / vat / gst / sales_tax / service_fee / platform_fee / processing_fee / environmental_fee / other_fee), `feeType` (tax / fee), `calculationType` (percentage / fixed), `priceMode` (exclusive / inclusive), `country`, `province`, `city`, `appliesTo` (order / shipping / products / specific_products / categories / payment_method / customer_type), `isActive` (true / false), `isDefault` (true / false), `sortBy` (createdAt / updatedAt / priority / sortOrder / name), `sortOrder` (asc / desc) | `rules`, `region` (`label` and `choices`: the states a tax can be for; null where the country of the shop has none), `pagination`, `summary` | access test, `verify london` |
| PATCH | `/api/tax/rules/:id/status` | Store team: manager, owner | `updateTaxRuleStatusController` / `updateTaxRuleStatus` | Address: `id`. Body: `isActive` (yes/no) | `rule` | access test |
| GET | `/api/tax/rules/:id` | Store team: manager, owner | `getTaxRuleByIdController` / `getTaxRuleById` | Address: `id` | `rule` | access test |
| PATCH | `/api/tax/rules/:id` | Store team: manager, owner | `updateTaxRuleController` / `updateTaxRule` | Address: `id`. Body: optional `name`, `slug`, `description`, `ruleType` (tax / vat / gst / sales_tax / service_fee / platform_fee / processing_fee / environmental_fee / other_fee), `taxType` (percentage / fixed), `feeType` (tax / fee), `rate`, `fixedAmount`, `calculationType` (percentage / fixed), `priceMode` (exclusive / inclusive), `country`, `province`, `city`, `postalCodes` (list), `appliesTo` (order / shipping / products / specific_products / categories / payment_method / customer_type), `productCategories` (list), `productIds` (list), `customerTypes` (list), `paymentMethods` (list), `shippingMethods` (list), `minOrderAmount`, `maxOrderAmount`, `isCompound` (yes/no), `compoundOn` (list), `priority`, `isDefault` (yes/no), `startsAt`, `endsAt`, `label`, `displayOnInvoice` (yes/no), `displayOnCheckout` (yes/no), `isActive` (yes/no), `sortOrder`, `notes` | `rule` | access test |
| DELETE | `/api/tax/rules/:id` | Store team: manager, owner | `deleteTaxRuleController` / `deleteTaxRule` | Address: `id` | Message only | access test |

## Own Web Address Endpoints

A shop at `noor.pk` instead of `noor.example.com`. Only possible when `STOREFRONT_URL` holds `{slug}`. The server looks by itself too (`startAddressClock`): new names every ten minutes, open ones every hour. A name that is silent for three hours gives the shop back to its old address.

| Method | Path | Auth/Role | Controller/Service | Request | Response | Status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/own-address` | Store team: owner, manager | `getOwnAddressController` / `getOwnAddress` | None | `canHave`, `url`, `oldUrl` and `own`: `name`, `other`, `state` (`lines`, `proof`, `lock`, `elsewhere`, `open`, `silent`), `lines` with `state` and `found` | access test, `verify own-address` |
| PUT | `/api/own-address` | Store team: owner, manager; 20 in 10 minutes together with the check | `wishForAddressController` / `wishForAddress` | `name` | The same | access test, `verify own-address` |
| POST | `/api/own-address/check` | Store team: owner, manager | `checkOwnAddressController` / `checkOwnAddress` | None | The same. 409 when another shop has proven this name | access test, `verify own-address` |
| DELETE | `/api/own-address` | Store team: owner, manager | `removeOwnAddressController` / `removeOwnAddress` | None | The same | access test, `verify own-address` |
| GET | `/api/own-address/shop` | Public | `shopAtController` / `findShopAt` | Query: `host` | `slug`, `goTo`, `isUnknown`, for the web server of the stores | `verify own-address` |
| GET | `/api/own-address/certificate` | Public | `certificateController` / `mayHaveCertificate` | Query: `domain` | 200 or 404, for a server that makes certificates by itself | `verify own-address` |

## Files Endpoints

What an owner takes along as a spreadsheet. The admin writes the file itself (`apps/admin/app/files`). Products come from the product list, and newsletter addresses from `/api/newsletter/subscribers/active`.

| Method | Path | Auth/Role | Controller/Service | Request | Response | Status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/files/orders` | Store team: owner, manager | `ordersFileController` / `listOrdersForFile` | Query: `from`, `to` (days like `2026-12-28`, in the time of the shop), `after` | `orders`, up to 1,000 with the oldest first, and `next` for the part after them | access test, `verify shop-files` |
| GET | `/api/files/customers` | Store team: owner, manager | `customersFileController` / `listCustomersForFile` | Query: `page` | `customers`, up to 5,000, with the notes of the shop, and `next` | access test, `verify shop-files` |

## P1: Team

The people who sign in to one store's admin. Only its owner, and only their own store: the store comes from the session. A person who is switched off does not count for the plan's limit; switching them on again needs a free place. Nobody changes their own level or switches themself off, so a store always keeps an owner.

| Method | Path | Access | Controller / Service | Request | Response | Status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/team` | Store team: owner | `listTeamController` / `listTeam` | None | `members` (safe users), `places` (`used`, `limit`) | working |
| POST | `/api/team` | Store team: owner | `addTeamMemberController` / `addTeamMember` | Body: `name`, `email`, `staffTier` | `member`, `password` (made by the API, shown once), `emailed` | working |
| PATCH | `/api/team/:id` | Store team: owner | `updateTeamMemberController` / `updateTeamMember` | Body: `staffTier` and/or `isActive` | `member`. Works at once, also for somebody who is signed in | working |
| POST | `/api/team/:id/new-password` | Store team: owner | `giveNewPasswordController` / `giveNewPassword` | None | `member`, `password` (shown once), `emailed`. Ends their other sessions | working |
| DELETE | `/api/team/:id/second-step` | Store team: owner | `helpWithSecondStepController` / `removeSecondStep` | None | `member`. For a lost phone: their password is enough again, and their devices are signed out | access test, `verify sign-in` |

## P2: Notifications

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/notifications` | Store team: manager, owner | `createNotificationController` / `createNotification` | Body: `title`, `message`; optional `type` (info / success / warning / error / system), `category` (order / payment / product / stock / review / contact / newsletter / coupon / banner / page / settings / user / system / other), `priority` (low / normal / high / urgent), `recipientType` (all_admins / role_based / specific_user), `recipient`, `roles` (list), `actionUrl`, `actionLabel`, `entityType` (order / product / review / contact_message / newsletter_subscriber / coupon / banner / page / user / category / system / other), `entityId`, `metadata`, `expiresAt` | `notification` (201) | access test |
| GET | `/api/notifications` | Store team: every role | `listNotificationsController` / `listNotifications` | Query: optional `page`, `limit`, `search`, `type` (info / success / warning / error / system), `category` (order / payment / product / stock / review / contact / newsletter / coupon / banner / page / settings / user / system / other), `priority` (low / normal / high / urgent), `isRead` (true / false), `recipientType` (all_admins / role_based / specific_user), `recipient`, `role`, `entityType` (order / product / review / contact_message / newsletter_subscriber / coupon / banner / page / user / category / system / other), `includeExpired` (true / false), `sortBy` (createdAt / updatedAt / title / priority), `sortOrder` (asc / desc), `dateFrom`, `dateTo` | `notifications`, `pagination`, `summary` | access test |
| GET | `/api/notifications/my` | Store team: every role | `listMyNotificationsController` / `listMyNotifications` | Query: optional `page`, `limit`, `isRead` (true / false), `category` (order / payment / product / stock / review / contact / newsletter / coupon / banner / page / settings / user / system / other), `priority` (low / normal / high / urgent), `includeExpired` (true / false) | `notifications`, `pagination`, `summary` | access test |
| GET | `/api/notifications/unread` | Store team: every role | `listUnreadNotificationsController` / `listUnreadNotifications` | Query: optional `limit`, `category` (order / payment / product / stock / review / contact / newsletter / coupon / banner / page / settings / user / system / other), `priority` (low / normal / high / urgent) | `notifications`, `count` | access test |
| PATCH | `/api/notifications/mark-all-read` | Store team: every role | `markAllNotificationsReadController` / `markAllNotificationsRead` | Query: optional `includeExpired` (true / false) | `modifiedCount` | access test |
| DELETE | `/api/notifications/read/clear` | Store team: manager, owner | `clearReadNotificationsController` / `clearReadNotifications` | Query: optional `scope` (my / all) | `deletedCount` | access test |
| PATCH | `/api/notifications/:id/read` | Store team: every role | `markNotificationReadController` / `markNotificationRead` | Address: `id` | `notification` | access test |
| PATCH | `/api/notifications/:id/unread` | Store team: every role | `markNotificationUnreadController` / `markNotificationUnread` | Address: `id` | `notification` | access test |
| GET | `/api/notifications/:id` | Store team: every role | `getNotificationByIdController` / `getNotificationById` | Address: `id` | `notification` | access test |
| PATCH | `/api/notifications/:id` | Store team: manager, owner | `updateNotificationController` / `updateNotification` | Address: `id`. Body: optional `title`, `message`, `type` (info / success / warning / error / system), `category` (order / payment / product / stock / review / contact / newsletter / coupon / banner / page / settings / user / system / other), `priority` (low / normal / high / urgent), `recipientType` (all_admins / role_based / specific_user), `recipient`, `roles` (list), `actionUrl`, `actionLabel`, `entityType` (order / product / review / contact_message / newsletter_subscriber / coupon / banner / page / user / category / system / other), `entityId`, `metadata`, `expiresAt` | `notification` | access test |
| DELETE | `/api/notifications/:id` | Store team: manager, owner | `deleteNotificationController` / `deleteNotification` | Address: `id` | Message only | access test |

## P2: News On The Phone

News from the bell on the phones and computers of the team (Web Push, sent by the browser makers, no paid service). Everybody sees and changes only their own devices. Kinds: order / payment / contact / stock / review. The keys come from `JWT_SECRET`: with another secret, a device asks again when the admin is opened there.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/push/devices` | Store team: every role | `listPushDevicesController` / `listPushDevices` | None | `publicKey`, `devices` | access test, `verify push` |
| POST | `/api/push/devices` | Store team: every role, but not "View as Admin" | `savePushDeviceController` / `savePushDevice` | Body: `endpoint` (only the push services of browser makers), `p256dh`, `auth`; optional `name`, `kinds` (list) | `device` | access test, `verify push` |
| POST | `/api/push/devices/forget` | Store team: every role | `forgetPushDeviceController` / `forgetPushDevice` | Body: `endpoint` | none: signing out | access test, `verify push` |
| PATCH | `/api/push/devices/:id` | Store team: every role | `changePushDeviceController` / `changePushDevice` | Address: `id`. Body: `kinds` (list) | `device` | access test, `verify push`, `verify borders` |
| DELETE | `/api/push/devices/:id` | Store team: every role | `removePushDeviceController` / `removePushDevice` | Address: `id` | none | access test, `verify push`, `verify borders` |
| POST | `/api/push/devices/:id/try` | Store team: every role | `tryPushDeviceController` / `tryPushDevice` | Address: `id` | none: the device rings; 409 when it does not answer anymore | access test, `verify push`, `verify borders` |

## P2: Analytics

Read only.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/analytics/overview` | Store team: viewer, manager, owner | `dashboardOverviewController` / `getDashboardOverview` | None | `overview` (products, orders, revenue, customers) and the lists of the dashboard | access test |
| GET | `/api/analytics/kpis` | Store team: viewer, manager, owner | `analyticsKpisController` / `getAnalyticsKpis` | Query: `range` (today / yesterday / last_7_days / last_30_days / month_to_date / last_month / custom); optional `from`, `to` | `range`, `comparisonRange`, `metrics`: revenue, refunds, orders, new customers and average order, each with the change | access test |
| GET | `/api/analytics/trend` | Store team: viewer, manager, owner | `analyticsTrendController` / `getAnalyticsTrend` | Query: `range` (today / yesterday / last_7_days / last_30_days / month_to_date / last_month / custom); optional `from`, `to` | `range`, `granularity`, `points` | access test |
| GET | `/api/analytics/sales` | Store team: viewer, manager, owner | `salesAnalyticsController` / `getSalesAnalytics` | Query: optional `period` (daily / weekly / monthly / yearly), `year`, `month` | `totalRevenue`, `totalOrders`, `averageOrderValue`, `chartData` | access test |
| GET | `/api/analytics/orders` | Store team: viewer, manager, owner | `orderAnalyticsController` / `getOrderAnalytics` | None | `totalOrders` and the number of orders per status | access test |
| GET | `/api/analytics/products` | Store team: viewer, manager, owner | `productAnalyticsController` / `getProductAnalytics` | Query: optional `lowStockThreshold` | Numbers of products (active, low stock, out of stock, featured, samples) and `topSellingProducts` | access test |
| GET | `/api/analytics/recent-activity` | Store team: viewer, manager, owner | `recentActivityController` / `getRecentActivity` | Query: optional `limit` | `recentOrders`, `recentProducts`, `recentReviews`, `recentCoupons` | access test |
| GET | `/api/analytics/customers` | Store team: viewer, manager, owner | `customerOverviewController` / `getCustomerOverview` | None | `totalCustomers`, `purchasers`, `repeatCustomerRate`, `averageLifetimeValue`, `topCustomers` | access test |
| GET | `/api/analytics/onboarding` | Store team: viewer, manager, owner | `onboardingStatusController` / `getOnboardingStatus` | None | `steps` (`id`, `label`, `description`, `href`, `required`, `done` and sometimes `also`, a second way out; also what the shop finds in itself: dead links, template words, a row that stands twice, products without a photo or with the same one), `completedCount`, `totalCount`, `requiredLeft`, `dismissed` | access test |

## P2: What You Earn

What a shop pays, and what is left of its sales. Never for shoppers. The sales are the same number as in Analytics: delivered orders of the month, without what was given back. A new order keeps the costs of its day; an order from before a cost was written down uses the one of today.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/earnings` | Store team: viewer, manager, owner | `getMonthEarningsController` / `getMonthEarnings` | Query: optional `month` (2026-12; empty is this month) | `sales`, `refunded`, `fromProducts`, `fromDelivery`, `taxes`, `goods`, `parcels`, `cameBack`, `other`, `profit`, `count`, `products` (one row each, best first), `expenses`, `onTheWay`, `before` (the month before), `isComplete` (no cost is missing), `isRunning`, `firstMonth`, `parcelCosts` | `verify earnings` |
| GET | `/api/earnings/costs` | Store team: viewer, manager, owner | `listCostsController` / `listCosts` | Query: optional `page`, `limit`, `search`, `show` (all / missing), `product` (id) | `products` (`price`, `cost`, `sizes` with their own `cost`), `counts` (`all`, `missing`), `pagination` | `verify earnings` |
| PUT | `/api/earnings/costs` | Store team: manager, owner | `saveCostsController` / `saveCosts` | Body: `costs` (up to 300: `product`, optional `variantId`, `cost` or null); optional `forOldOrders` (the old number was wrong, so older orders get the new one too) | `saved`, `changed` (costs that were different before) | `verify earnings` |
| PUT | `/api/earnings/parcels` | Store team: manager, owner | `saveParcelCostsController` / `saveParcelCosts` | Body: `parcel` and `back` (what the courier takes for one parcel, and for its way back; or null); optional `forOldOrders` | `parcel`, `back`, `hadOther` | `verify earnings` |
| GET | `/api/earnings/orders/:id` | Store team: viewer, manager, owner | `getOrderEarningsController` / `getOrderEarnings` | Address: `id` | `state` (expected / arrived / cameBack / cancelled), `sales`, `taxes`, `goods`, `parcel`, `left`, `missing` (names without a cost), `parcelPaid` | `verify earnings` |
| PUT | `/api/earnings/orders/:id` | Store team: manager, owner | `saveOrderParcelController` / `saveOrderParcel` | Address: `id`. Body: `parcel` (what the courier really took for this order, or null for the usual cost) | The same as the row above | `verify earnings` |
| POST | `/api/earnings/expenses` | Store team: manager, owner | `createExpenseController` / `createExpense` | Body: `label`, `amount`, `month`; optional `isMonthly` (counts in every month from this one on) | `expense` (201) | `verify earnings` |
| PATCH | `/api/earnings/expenses/:id` | Store team: manager, owner | `updateExpenseController` / `updateExpense` | Address: `id`. Body: `label`, `amount`, `month` (a cost of every month gets the new amount from this month on) | `expense` | `verify earnings` |
| DELETE | `/api/earnings/expenses/:id` | Store team: manager, owner | `deleteExpenseController` / `deleteExpense` | Address: `id`. Query: optional `month` (a cost of every month ends before this one; empty takes it away everywhere) | `ended` (its last month, or null) | `verify earnings` |

## P1: Gift Cards And Credit

A way to pay, not a discount: the order costs the same, and its tax too. Every balance changes in one place (`moveMoney`), inside a transaction and with a line that says why. The whole code is shown only to somebody who may also make a card. Shoppers type gift cards into the box for discount codes; the checkout takes them as `giftCodes` (up to 5) and answers with `credits` and `toPay`. An order remembers them in `credits`; `paymentMethod` is `store_credit` when cards paid for all of it.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/gift-cards/look` | Public (30 in 10 minutes) | `lookAtGiftCardController` / `lookAtGiftCard` | Body: `code` | `card`: `code`, `state` (open / empty / expired / stopped), `kind`, `amount`, `left`, `name`, `message`, `validUntil`. 404 for an unknown code | `verify gift-cards` |
| GET | `/api/gift-cards` | Store team: viewer, manager, owner | `listGiftCardsController` / `listGiftCards` | Query: optional `page`, `limit`, `search` (name, phone, email, last four signs or a whole code), `show` (open / over / all) | `cards` (without code), `open` (`count`, `worth`: what the shop still owes), `counts`, `pagination` | `verify gift-cards` |
| POST | `/api/gift-cards` | Store team: manager, owner | `createGiftCardController` / `createGiftCard` | Body: `amount`, `kind` (sold / present); optional `paidBy` (cash / bank_transfer / card: writes a payment down), `name`, `phone`, `email`, `message`, `validUntil`, `sendEmail` | `card` with its `code`, `isEmailed` (201) | `verify gift-cards` |
| GET | `/api/gift-cards/:id` | Store team: viewer, manager, owner | `getGiftCardController` / `getGiftCard` | Address: `id` | `card` with its `moves`; `code` only for manager and owner | `verify gift-cards` |
| PATCH | `/api/gift-cards/:id` | Store team: manager, owner | `updateGiftCardController` / `updateGiftCard` | Address: `id`. Body: any of `name`, `phone`, `email`, `message`, `validUntil`, `isStopped` | `card` | `verify gift-cards` |
| POST | `/api/gift-cards/:id/change` | Store team: manager, owner | `changeGiftCardController` / `changeGiftCard` | Address: `id`. Body: `amount` (below zero takes something away), optional `note` | `card`. 409 when less is on it | `verify gift-cards` |
| POST | `/api/gift-cards/:id/email` | Store team: manager, owner | `emailGiftCardController` / `emailGiftCard` | Address: `id` | `isEmailed`. 400 without an email address | email test, `verify store-borders` |

## P1: Ready-Made Designs

Puts the design of one of the nine kinds of shop on a shop that is already there. `mode` is `design` (look, colours, hero, home page, menu and missing pages around the shop's own products) or `samples` (the whole sample shop; the shop's own products, categories and collections rest, hidden, and the shop takes no orders while there are samples). How the shop looked before is saved each time (the last five), and going back puts every record back as it was. Orders and customers are never touched.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | `/api/designs` | Store team: viewer, manager, owner | `listDesignsController` / `listDesigns` | None | `kits` (type, look, colours, photos), `storeType` worn now, `ownProducts`, and `before` (type, mode, changedAt, resting) when there is a way back | access test, `verify designs` |
| POST | `/api/designs` | Store team: manager, owner | `chooseDesignController` / `chooseDesign` | Body: `type`; optional `mode` (`design` or `samples`) | `claims`: texts that speak about the shop (`part`, `text`) and have to be read by the owner. 409 while another change is running. If anything goes wrong, the old design is put back | access test, `verify designs` |
| POST | `/api/designs/back` | Store team: manager, owner | `goBackController` / `goBack` | None | Message only. What the design brought goes, except for what somebody changed since. 404 when there is nothing to go back to | access test, `verify designs` |
| POST | `/api/designs/try` | Store team: manager, owner | `tryDesignController` / `tryDesign` | Body: `type`; optional `mode` | `token`: shows the store in this design at `/?design=token` for two hours. Nothing is saved | access test, `verify designs` |
| GET | `/api/designs/try/:token` | Public, with the token of a look | `readTryController` / `readTry` | Address: `token` | `dress`, `hero`, `sections`, `menu`, `questions`, and `shop` (samples: `products`, `categories`, `collections`) or null. 404 when it is over or for another store. The token is no sign-in | access test, `verify designs` |

## P2: Admin Search

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/search` | Store team: every role | `globalSearchController` / `globalSearch` | Query: optional `q` | `query`, `products`, `orders`, `customers`: only the kinds this role may see. Orders and customers are found by phone number too | access test |
