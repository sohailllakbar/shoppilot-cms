# ShopPilot CMS API Matrix

This document tracks backend API documentation, Postman readiness, and tested status by module.

**Last control-room audit:** 2026-06-20. Postman collection was synced with the current route surface through Collections, Navigation Builder, Page Sections, Hero Section Builder, Announcement Bar Builder, Product Attributes / Options, checkout delivery/payment rules, and structured product cart/checkout payloads. The 2026-06-20 end-to-end business workflow QA passed for admin auth, category creation, structured product creation, public product visibility, customer registration, cart add with selected options/variant, checkout order creation, cart clearing, stock/variant-stock decrement, admin order read, and order status update.

## Status Rules

- Endpoint status values: `working`, `partial`, `broken`, `missing`, `untested`.
- Module status values: `Pending`, `In Progress`, `Ready for Postman Testing`, `Tested - Working`, `Tested - Partial`, `Tested - Broken`, `Missing`, `Needs Fix`, `Retest Required`, `Complete`.
- A P0 module is marked `Complete` only when its required P0 endpoints are documented and reported working from Postman testing.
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

All responses carry `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: no-referrer` (plus HSTS when `NODE_ENV=production`); `X-Powered-By` is removed and JSON bodies are capped at 1 MB. Public write endpoints are rate-limited per client IP (in-memory, per API instance) and answer `429` with a `Retry-After` header when exceeded:

| Endpoint | Limit |
| --- | --- |
| `POST /api/auth/login`, `POST /api/auth/register` | 20 per 15 minutes, and at most 30 sign-in attempts per 15 minutes for one email, from all visitors together |
| `POST /api/uploads/image` | 200 per 10 minutes |
| `POST /api/contact/messages` | 8 per 10 minutes |
| `POST /api/newsletter/subscribe` | 10 per 10 minutes |
| `POST /api/reviews` | 10 per 10 minutes |
| `POST /api/coupons/validate` | 30 per 10 minutes |
| `PATCH /api/newsletter/unsubscribe` | 10 per 10 minutes |
| `POST /api/auth/forgot-password` | 5 per 15 minutes |
| `POST /api/auth/reset-password` | 10 per 15 minutes |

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
| POST | `/api/auth/login` | Public | `loginController` / `loginUser` | Body: `email`, `password` | Auth `token` and safe `user`; updates `lastLoginAt` | working |
| POST | `/api/auth/forgot-password` | Public; customers only; 5 per 15 minutes | `forgotPasswordController` / `requestPasswordReset` | Body: `email` | Same message whether or not the account exists; emails a single-use link valid 30 minutes (needs SMTP) | working |
| POST | `/api/auth/reset-password` | Public; reset token; 10 per 15 minutes | `resetPasswordController` / `resetPassword` | Body: `token`, `password` (min 8) | Sets the new password and ends earlier sessions; 400 if the link is invalid, used or expired | working |
| GET | `/api/auth/me` | Authenticated bearer token | `meController` / `UserModel.findById` | Header: `Authorization: Bearer <token>` | Current safe `user` | working |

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

**Operational scripts**

| Command | Purpose | Status |
|---|---|---|
| `pnpm --filter @shoppilot/api migrate:multi-tenant` | Creates/backfills default store, stamps `storeId`, rebuilds indexes, prints `DEFAULT_STORE_ID` | implemented |
| `pnpm --filter @shoppilot/api exec tsx src/scripts/verify-tenant-isolation.ts` | Dev sanity check proving store A cannot list or directly fetch store B category data | implemented |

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
| GET | `/api/products` | Public; visitors and customers only get live content | `listProductsController` / `listProducts` | Pagination query, optional `category`, `isActive`, `isFeatured`, `search`, `minPrice`, `maxPrice`, `inStockOnly`, `soldOutOnly`, `tag`, `attribute`, `size`, `color` (several with commas), `sort` | Product `items` with populated category and `pagination`; `search` with `sort=relevance` (default) needs every word, in any order, best match first; `closestMatches: true` when only some words matched; supports storefront search/filter/sort UX | working |
| GET | `/api/products/filters` | Public; live products only | `getProductFiltersController` / `getProductFilters` | Optional query: `category` (ObjectId), `collection` (slug) | `filters`: sizes, colors (label, hex), tags, attributes, price range | working |
| GET | `/api/products/slug/:slug` | Public; live products only. A signed-in owner gets their own store | `getProductBySlugController` / `getLiveProductBySlug` | Param: product slug (or ObjectId, for older links) | `product` with populated category; 404 when missing or hidden | working |
| GET | `/api/products/:id` | Staff: `super_admin`, `store_admin` | `getProductController` / `getProductById` | Param: product ObjectId | `product` with populated category | working |
| POST | `/api/products` | Admin: `super_admin`, `store_admin` | `createProductController` / `createProduct` | Body: product catalog fields, including newer optional structured `attributes`, customer-selectable `options`, and embedded `variants` | Created `product` | partial |
| PATCH | `/api/products/:id` | Admin: `super_admin`, `store_admin` | `updateProductController` / `updateProduct` | Param: product ObjectId; body: product fields, including newer optional structured `attributes`, customer-selectable `options`, and embedded `variants` | Updated `product` | partial |
| DELETE | `/api/products/:id` | Admin: `super_admin`, `store_admin` | `deleteProductController` / `deleteProduct` | Param: product ObjectId | Deleted `product` | working |

## P0: Customers

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/customers/summary` | Admin: `super_admin`, `store_admin` | `getCustomerSummaryController` / customer service | Summary query | Customer totals and summary metrics | working |
| GET | `/api/customers/me` | Authenticated customer bearer token | `getCustomerMeController` / `getAuthenticatedCustomerAccount` | Query: optional `limit` for recent orders | Current customer profile, stats, and recent orders tied to the authenticated customer's email | working |
| GET | `/api/customers/email/:email` | Admin: `super_admin`, `store_admin` | `getCustomerByEmailController` / customer service | Param: customer email | Customer profile by email | working |
| GET | `/api/customers` | Admin: `super_admin`, `store_admin` | `listCustomersController` / customer service | Pagination/filter query | Customer list and pagination | working |
| GET | `/api/customers/:id/orders` | Admin: `super_admin`, `store_admin` | `getCustomerOrdersController` / customer service | Param: customer ObjectId | Customer orders | working |
| GET | `/api/customers/:id/invoices` | Admin: `super_admin`, `store_admin` | `getCustomerInvoicesController` / customer service | Param: customer ObjectId | Customer invoices | working |
| GET | `/api/customers/:id/returns` | Admin: `super_admin`, `store_admin` | `getCustomerReturnsController` / customer service | Param: customer ObjectId | Customer return requests | working |
| GET | `/api/customers/:id/reviews` | Admin: `super_admin`, `store_admin` | `getCustomerReviewsController` / customer service | Param: customer ObjectId | Customer reviews | working |
| GET | `/api/customers/:id/activity` | Admin: `super_admin`, `store_admin` | `getCustomerActivityController` / customer service | Param: customer ObjectId; activity query | Customer activity timeline | working |
| PATCH | `/api/customers/:id/status` | Admin: `super_admin`, `store_admin` | `updateCustomerStatusController` / customer service | Param: customer ObjectId; body: status data | Updated customer status | working |
| GET | `/api/customers/:id` | Admin: `super_admin`, `store_admin` | `getCustomerByIdController` / customer service | Param: customer ObjectId | Customer detail | working |
| PATCH | `/api/customers/:id` | Admin: `super_admin`, `store_admin` | `updateCustomerController` / customer service | Param: customer ObjectId; body: editable profile fields | Updated customer profile | working |

## P0: Orders

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/orders` | Staff with orders manage permission | `createOrderController` / `createOrder` | Body: customer, shipping, item, amount, payment fields | Created `order` with calculated totals | working |
| POST | `/api/orders/track` | Public, rate limited | `trackOrderController` / `trackOrder` | `orderNumber`, `phone` | `order` progress, items and `returns` (`canAsk`, `until`, latest `request`); never the name, email or address | working |
| POST | `/api/orders/track/return` | Public, rate limited | `requestReturnController` / `requestReturn` | `orderNumber`, `phone`, `requestType` (`return`/`exchange`), `reason`, `details`, `items` (`index`, `quantity`) | `requestNumber`; `409` outside the store's `returnDays` or while a request is open | working |
| GET | `/api/orders` | Admin: `super_admin`, `store_admin` | `listOrdersController` / `listOrders` | Pagination query, optional `status`, `search`, `payment` (`outstanding` = unpaid or failed and not cancelled, or `unpaid`/`paid`/`failed`/`refunded`); search supports customer name/email/phone and generated `ORD-xxxxxx` order references | `orders` and `pagination` | working |
| GET | `/api/orders/summary` | Admin: `super_admin`, `store_admin` | `orderSummaryController` / `getOrderSummary` | None | Order counts by status/payment plus total, delivered, and open order value metrics, and money still to collect (`outstandingOrders`, `outstandingValue`, `deliveredUnpaidOrders`, `deliveredUnpaidValue`) | working |
| GET | `/api/orders/:id` | Admin: `super_admin`, `store_admin` | `getOrderController` / `getOrderById` | Param: order ObjectId | `order` | working |
| PATCH | `/api/orders/:id/status` | Admin: `super_admin`, `store_admin` | `updateOrderStatusController` / `updateOrderStatus` | Param: order ObjectId; body: `status` | Updated `order`. `cancelled` returns the items to stock; leaving `cancelled` reserves them again (`400` if sold meanwhile). Emails the customer on `confirmed`, `shipped`, `delivered`, `cancelled` (needs SMTP) | working |
| PATCH | `/api/orders/:id/mark-paid` | Staff with orders manage permission (Owner, Manager) | `markOrderPaidController` / `markOrderAsPaid` | Param: order ObjectId; body: optional `paymentReference` | Updated `order`; records a payment for the open amount and settles the order's single open invoice. `400` when already paid, refunded or cancelled | working |
| PATCH | `/api/orders/:id/undo-payment` | Staff with orders manage permission (Owner, Manager) | `undoOrderPaymentController` / `undoOrderPayment` | Param: order ObjectId | Updated `order` set back to unpaid; the payment record stays as `cancelled`. Only for payments recorded with `mark-paid` | working |
| DELETE | `/api/orders/:id` | Admin: `super_admin`, `store_admin` | `deleteOrderController` / `deleteOrder` | Param: order ObjectId | Delete success message; an order not yet shipped returns its items to stock | working |

## P0: Inventory

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/inventory` | Admin: `super_admin`, `store_admin` | `createInventoryController` / inventory service | Body: inventory record fields | Created inventory record | working |
| GET | `/api/inventory` | Admin: `super_admin`, `store_admin` | `listInventoryController` / inventory service | Pagination/filter query, including `search`, `stockStatus`, `isActive`, low-stock, warehouse/supplier, product, and sorting | Inventory list, pagination, and summary including missing product link cleanup count. Quantities follow the product's real stock, so orders and cancellations show here at once | working |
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
| GET | `/api/payments` | Admin: `super_admin`, `store_admin` | `listPaymentTransactionsController` / payment service | Pagination/filter query, including `search`, `paymentStatus`, `paymentMethod`, amount/date filters, and sorting | Payment transaction list with filtered summary | working |
| PATCH | `/api/payments/:id/status` | Admin: `super_admin`, `store_admin` | `updatePaymentStatusController` / payment service | Param: payment ObjectId; body: status data | Updated payment status | working |
| PATCH | `/api/payments/:id/mark-paid` | Admin: `super_admin`, `store_admin` | `markPaymentAsPaidController` / payment service | Param: payment ObjectId; body: paid data | Payment marked paid | working |
| PATCH | `/api/payments/:id/mark-failed` | Admin: `super_admin`, `store_admin` | `markPaymentAsFailedController` / payment service | Param: payment ObjectId; body: failure data | Payment marked failed | working |
| PATCH | `/api/payments/:id/mark-refunded` | Admin: `super_admin`, `store_admin` | `markPaymentAsRefundedController` / payment service | Param: payment ObjectId; body: refund data | Payment marked refunded | working |
| GET | `/api/payments/:id/history` | Admin: `super_admin`, `store_admin` | `getPaymentHistoryController` / payment service | Param: payment ObjectId; history query | Payment history | working |
| GET | `/api/payments/:id` | Admin: `super_admin`, `store_admin` | `getPaymentTransactionByIdController` / payment service | Param: payment ObjectId | Payment detail | working |
| PATCH | `/api/payments/:id` | Admin: `super_admin`, `store_admin` | `updatePaymentTransactionController` / payment service | Param: payment ObjectId; body: payment fields | Updated payment transaction | working |
| DELETE | `/api/payments/:id` | Admin: `super_admin`, `store_admin` | `deletePaymentTransactionController` / payment service | Param: payment ObjectId | Deleted payment transaction | working |

## P0: Invoices

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/invoices/summary` | Admin: `super_admin`, `store_admin` | `getInvoiceSummaryController` / invoice service | Summary query | Invoice summary metrics | working |
| GET | `/api/invoices/number/:invoiceNumber` | Admin: `super_admin`, `store_admin` | `getInvoiceByNumberController` / invoice service | Param: invoice number | Invoice by number | working |
| GET | `/api/invoices/order/:orderId` | Admin: `super_admin`, `store_admin` | `getInvoicesByOrderController` / invoice service | Param: order ObjectId | Invoices for order | working |
| POST | `/api/invoices/order/:orderId` | Admin: `super_admin`, `store_admin` | `createInvoiceForOrderController` / invoice service | Param: order ObjectId; no body | The order's invoice: the one it has already (200) or a new one with the order's own amounts (201). 400 for a cancelled or refunded order | working |
| POST | `/api/invoices` | Admin: `super_admin`, `store_admin` | `createInvoiceController` / invoice service | Body: invoice fields | Created invoice | working |
| GET | `/api/invoices` | Admin: `super_admin`, `store_admin` | `listInvoicesController` / invoice service | Pagination/filter query, including `search`, `invoiceStatus`, `paymentStatus`, method, amount/date filters, and sorting | Invoice list | working |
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
| GET | `/api/returns` | Admin: `super_admin`, `store_admin` | `listReturnRequestsController` / return service | Pagination/filter query, including `search`, request/refund/return status, type, reason, amount/date filters, and sorting | Return request list | working |
| PATCH | `/api/returns/:id/status` | Admin: `super_admin`, `store_admin` | `updateReturnRequestStatusController` / return service | Param: return ObjectId; body: status data | Updated return status. With `restockAllowed` the items go back into stock, once. The refund is also recorded on the order's payment, so the order, its invoice and the sales figures follow | working |
| PATCH | `/api/returns/:id/approve` | Admin: `super_admin`, `store_admin` | `approveReturnRequestController` / return service | Param: return ObjectId; body: approval data | Return request approved | working |
| PATCH | `/api/returns/:id/reject` | Admin: `super_admin`, `store_admin` | `rejectReturnRequestController` / return service | Param: return ObjectId; body: rejection data | Return request rejected | working |
| PATCH | `/api/returns/:id/mark-received` | Admin: `super_admin`, `store_admin` | `markReturnReceivedController` / return service | Param: return ObjectId; body: receipt data | Return marked received | working |
| PATCH | `/api/returns/:id/mark-refunded` | Admin: `super_admin`, `store_admin` | `markRefundProcessedController` / return service | Param: return ObjectId; body: refund data | Refund marked processed | working |
| GET | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `getReturnRequestByIdController` / return service | Param: return ObjectId | Return request detail | working |
| PATCH | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `updateReturnRequestController` / return service | Param: return ObjectId; body: return request fields | Updated return request | working |
| DELETE | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `deleteReturnRequestController` / return service | Param: return ObjectId | Deleted return request | working |

## P1: Stock Requests

Shoppers leave a phone number for a sold-out product or size. Admin page: `/waiting-customers`.

| Method | Path | Access | Controller / Service | Input | Output | Status |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/stock-requests` | Public, rate limited | `createStockRequestController` / `createStockRequest` | `product`, `phone`, optional `variantId`, `choices` (option names of this product), `name` | Message only; `409` when it can be bought already; asking twice is accepted once | working |
| GET | `/api/stock-requests` | Staff with orders view | `listStockRequestsController` / `listStockRequests` | Optional `status` (`waiting`/`told`) | `groups` per product and choice with `state` (`ready`/`soldOut`/`hidden`/`deleted`), `pieces` and `people` | working |
| PATCH | `/api/stock-requests/:id` | Staff with orders manage | `updateStockRequestController` / `updateStockRequest` | `status` (`waiting`/`told`) | Message only | working |
| DELETE | `/api/stock-requests/:id` | Staff with orders manage | `deleteStockRequestController` / `deleteStockRequest` | None | Message only | working |

## P0: Settings

**Module status:** Retest Required

Core settings endpoints were previously tested and working. The endpoint contract has since expanded with Product Detail Page Builder controls, so a focused settings retest is required before marking this module complete again.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/settings` | Public | `getStoreSettingsController` / settings service | None | Current store settings, including storefront header logo/name/action visibility fields, announcement bar fields, social links, policy links, footer defaults, and product detail page builder fields | partial |
| PATCH | `/api/settings` | Admin: `super_admin`, `store_admin` | `updateStoreSettingsController` / settings service | Body: store settings fields, including `headerLogoEnabled`, `headerStoreNameEnabled`, `headerSearchEnabled`, `headerAccountEnabled`, `headerWishlistEnabled`, `headerCartEnabled`, `headerCartLabel`, `announcementBarEnabled`, `announcementText`, `announcementLinkLabel`, `announcementLinkUrl`, internal/external policy URLs, and product detail controls such as `productPageTemplate`, `productPageBreadcrumbStyle`, `productPageMediaLayout`, gallery settings (`productPageImageFit`, `productPageImageAspectRatio`, `productPageZoomMode`, `productPageShowThumbnails`, `productPageBadgePosition`, `productPageMobileGalleryMode`), `productPageInfoStyle`, `productPageInfoBlocks` ordered block configuration, `productPageInfoSections` long-form section configuration, `productPageDefaultProductType`, purchase controls (`productPagePrimaryCtaLabel`, `productPageShowBuyNow`, `productPageBuyNowLabel`, `productPageShowWishlistButton`, `productPageWishlistLabel`, `productPageShowQuantitySelector`, `productPageCartFeedbackStyle`, `productPageSoldOutLabel`, `productPageShowLowStockMessage`, `productPageLowStockThreshold`, `productPagePurchaseButtonLayout`, `productPagePurchaseButtonSize`, `productPageStickyBuyEnabled`), trust controls (`productPageShowTrustNotes`, `productPageTrustBlockLayout`, `productPageTrustBlocks` for delivery/returns/secure checkout/support/guarantee/payment confidence), recommendation controls (`productPageRelatedTitle`, `productPageRelatedEyebrow`, `productPageRelatedDescription`, `productPageRelatedSource`, `productPageRelatedLimit`, `productPageRelatedLayout`, `productPageRelatedDesktopColumns`, `productPageRelatedMobileColumns`, `productPageRelatedShowViewAll`), size guide, product attributes/specifications controls (`productPageShowAttributes`, `productPageAttributesTitle`, `productPageAttributesDisplayMode`, `productPageShowAttributeGroups`, `productPageMobileAttributesMode`), variant summary controls (`productPageShowVariantSummary`, `productPageVariantSummaryLabel`), legacy SKU/category/tag visibility fallback, care/shipping copy, ask-question visibility fallback, and related products visibility | Updated store settings | partial |
| POST | `/api/settings/reset` | Admin: `super_admin`, `store_admin` | `resetStoreSettingsController` / settings service | None | Reset/default store settings | working |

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
| GET | `/api/reviews/testimonials` | Public | `listPublicTestimonialsController` / `listPublicTestimonials` | Optional query: `limit` up to 12 | Approved and featured reviews for storefront testimonial sections; no reviewer emails | untested |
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
| POST | `/api/page-sections` | Admin: `super_admin`, `store_admin` | `createPageSectionController` / page section service | Body: page key, type, content, data source, links, layout, sort/status fields. `settings` is checked for `shop_look` (`ratio`, `points`: up to 8 of product, `x`, `y` in percent), `product_tabs` (`tabs`: 1 to 6 of label, `source`, `category`) and `shop_videos` (`videos`: 1 to 12 of https `url`, product) | Created page section | validation test |
| PATCH | `/api/page-sections/reorder` | Admin: `super_admin`, `store_admin` + `websiteBuilder.manage` | `reorderPageSectionsController` / page section service | Body: `pageKey`, `ids` (page section ObjectIds in the order to show, 1 to 100, each once). 404 when one is not a section of this page and store | All sections of the page in the new order | validation test, `verify owner-pages` |
| PATCH | `/api/page-sections/:id/status` | Admin: `super_admin`, `store_admin` | `updatePageSectionStatusController` / page section service | Param: page section ObjectId; body: `isActive` | Updated page section status | untested |
| PATCH | `/api/page-sections/:id` | Admin: `super_admin`, `store_admin` | `updatePageSectionController` / page section service | Param: page section ObjectId; body: editable section fields | Updated page section | untested |
| DELETE | `/api/page-sections/:id` | Admin: `super_admin`, `store_admin` | `deletePageSectionController` / page section service | Param: page section ObjectId | Deleted page section | untested |

## P1: Collections

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/collections` | Public; visitors and customers only get live content | `listCollectionsController` / collection service | Pagination query, optional `search`, `isActive`, `sourceType` | Collections and pagination | untested |
| GET | `/api/collections/slug/:slug` | Public | `getCollectionBySlugController` / collection service | Param: collection slug; pagination query; optional `sort`, `search`, `minPrice`, `maxPrice`, `size`, `color`, `category`, `inStockOnly`, `tag`, `attribute` | Collection with filtered/sorted products and pagination | working |
| GET | `/api/collections/:id` | Staff: `super_admin`, `store_admin` | `getCollectionController` / collection service | Param: collection ObjectId | Collection detail | untested |
| POST | `/api/collections` | Admin: `super_admin`, `store_admin` | `createCollectionController` / collection service | Body: collection page fields, source type, linked category/products/tags, filter rules, SEO fields, display settings | Created collection | untested |
| PATCH | `/api/collections/:id` | Admin: `super_admin`, `store_admin` | `updateCollectionController` / collection service | Param: collection ObjectId; body: editable collection page/source/filter/SEO/display fields | Updated collection | untested |
| DELETE | `/api/collections/:id` | Admin: `super_admin`, `store_admin` | `deleteCollectionController` / collection service | Param: collection ObjectId | Deleted collection | untested |

## P1: SEO

**Module status:** Ready for Postman Testing

Read by the storefront web server (`apps/storefront/server`) to build page titles, link previews, `robots.txt` and `sitemap.xml`. Tenant is resolved the same way as other public routes.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/seo/page` | Public | `getSeoPageController` / SEO service | Query: `path` (required, starts with `/`, max 300) | `page`: found, storeName, language, title, description, image, noindex, product | untested |
| GET | `/api/seo/sitemap` | Public | `getSitemapController` / SEO service | None | `entries`: path and updatedAt for public pages | untested |

## Next API Control Priority

1. Run the synced Postman folders added on 2026-06-20: Product Attributes / Options, Announcement Bar Builder, Hero Section Builder, Navigation Builder, Page Sections, and Collections.
2. Retest expanded `/api/settings` Product Detail Page Builder fields.
3. Retest product update/delete with attributes, options, and variants after the E2E create/list/get path passed.
4. Retest cart update/remove with `selectedOptions` option signatures.
5. Retest checkout/order snapshots in Postman for selected options, variant title, SKU, price, image, payment-method availability, and store-controlled delivery fee.
