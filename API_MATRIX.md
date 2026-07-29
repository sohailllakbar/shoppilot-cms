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
| 17 | P1 | CMS - Banners | Tested - Working | Tested app module API. |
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
| POST | `/api/auth/register` | Public; development environment only | `registerController` / `registerUser` | Body: `name`, `email`, `password`, optional `role` | Auth `token` and safe `user`; 403 outside development | working |
| POST | `/api/auth/login` | Public | `loginController` / `loginUser` | Body: `email`, `password` | Auth `token` and safe `user`; updates `lastLoginAt` | working |
| GET | `/api/auth/me` | Authenticated bearer token | `meController` / `UserModel.findById` | Header: `Authorization: Bearer <token>` | Current safe `user` | working |

## P0: Platform Stores / Multi-Tenant Isolation

**Module status:** Ready for Postman Testing

Tenant context is seeded for every request by `tenantContextMiddleware`. Public storefront requests should send `X-Store-Slug: <store-slug>`; single-store/local deployments may use `DEFAULT_STORE_ID`. Tenant-scoped models fail closed when no store context exists unless a deliberate internal bypass is used.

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
| GET | `/api/categories` | Public | `listCategoriesController` / `listCategories` | Pagination query, optional `search`, `isActive` | Category `items` with `productCount` and `pagination` | working |
| GET | `/api/categories/summary` | Admin: `super_admin`, `store_admin` | `categorySummaryController` / `getCategorySummary` | None | Total, active, and inactive category counts for CMS summary cards | working |
| GET | `/api/categories/:id` | Public | `getCategoryController` / `getCategoryById` | Param: category ObjectId | `category` | working |
| POST | `/api/categories` | Admin: `super_admin`, `store_admin` | `createCategoryController` / `createCategory` | Body: category fields | Created `category` | working |
| PATCH | `/api/categories/:id` | Admin: `super_admin`, `store_admin` | `updateCategoryController` / `updateCategory` | Param: category ObjectId; body: category fields | Updated `category` | working |
| DELETE | `/api/categories/:id` | Admin: `super_admin`, `store_admin` | `deleteCategoryController` / `deleteCategory` | Param: category ObjectId | Deleted `category`; returns 409 when products still reference the category | working |

## P0: Products

**Module status:** Retest Required

Core product CRUD was previously tested and working. Since then, product create/update gained structured attributes, customer-selectable options, embedded variants, and downstream selected-option cart/order behavior. Retest product create/update before returning this module to complete.

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/products` | Public | `listProductsController` / `listProducts` | Pagination query, optional `category`, `isActive`, `isFeatured`, `search`, `minPrice`, `maxPrice`, `inStockOnly`, `tag`, `attribute`, `sort` | Product `items` with populated category and `pagination`; supports storefront search/filter/sort UX | working |
| GET | `/api/products/:id` | Public | `getProductController` / `getProductById` | Param: product ObjectId | `product` with populated category | working |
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
| POST | `/api/orders` | Public | `createOrderController` / `createOrder` | Body: customer, shipping, item, amount, payment fields | Created `order` with calculated totals | working |
| GET | `/api/orders` | Admin: `super_admin`, `store_admin` | `listOrdersController` / `listOrders` | Pagination query, optional `status`, `search`; search supports customer name/email/phone and generated `ORD-xxxxxx` order references | `orders` and `pagination` | working |
| GET | `/api/orders/summary` | Admin: `super_admin`, `store_admin` | `orderSummaryController` / `getOrderSummary` | None | Order counts by status/payment plus total, delivered, and open order value metrics | working |
| GET | `/api/orders/:id` | Admin: `super_admin`, `store_admin` | `getOrderController` / `getOrderById` | Param: order ObjectId | `order` | working |
| PATCH | `/api/orders/:id/status` | Admin: `super_admin`, `store_admin` | `updateOrderStatusController` / `updateOrderStatus` | Param: order ObjectId; body: `status` | Updated `order` | working |
| DELETE | `/api/orders/:id` | Admin: `super_admin`, `store_admin` | `deleteOrderController` / `deleteOrder` | Param: order ObjectId | Delete success message | working |

## P0: Inventory

**Module status:** Complete

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/inventory` | Admin: `super_admin`, `store_admin` | `createInventoryController` / inventory service | Body: inventory record fields | Created inventory record | working |
| GET | `/api/inventory` | Admin: `super_admin`, `store_admin` | `listInventoryController` / inventory service | Pagination/filter query, including `search`, `stockStatus`, `isActive`, low-stock, warehouse/supplier, product, and sorting | Inventory list, pagination, and summary including missing product link cleanup count | working |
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
| POST | `/api/returns` | Public | `createReturnRequestController` / return service | Body: return request fields | Created return request | working |
| GET | `/api/returns/summary` | Admin: `super_admin`, `store_admin` | `getReturnRequestSummaryController` / return service | Summary query | Return request summary metrics | working |
| GET | `/api/returns/order/:orderId` | Admin: `super_admin`, `store_admin` | `getReturnRequestsByOrderController` / return service | Param: order ObjectId | Return requests for order | working |
| GET | `/api/returns/customer/:email` | Admin: `super_admin`, `store_admin` | `getReturnRequestsByCustomerController` / return service | Param: customer email | Return requests for customer | working |
| GET | `/api/returns` | Admin: `super_admin`, `store_admin` | `listReturnRequestsController` / return service | Pagination/filter query, including `search`, request/refund/return status, type, reason, amount/date filters, and sorting | Return request list | working |
| PATCH | `/api/returns/:id/status` | Admin: `super_admin`, `store_admin` | `updateReturnRequestStatusController` / return service | Param: return ObjectId; body: status data | Updated return status | working |
| PATCH | `/api/returns/:id/approve` | Admin: `super_admin`, `store_admin` | `approveReturnRequestController` / return service | Param: return ObjectId; body: approval data | Return request approved | working |
| PATCH | `/api/returns/:id/reject` | Admin: `super_admin`, `store_admin` | `rejectReturnRequestController` / return service | Param: return ObjectId; body: rejection data | Return request rejected | working |
| PATCH | `/api/returns/:id/mark-received` | Admin: `super_admin`, `store_admin` | `markReturnReceivedController` / return service | Param: return ObjectId; body: receipt data | Return marked received | working |
| PATCH | `/api/returns/:id/mark-refunded` | Admin: `super_admin`, `store_admin` | `markRefundProcessedController` / return service | Param: return ObjectId; body: refund data | Refund marked processed | working |
| GET | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `getReturnRequestByIdController` / return service | Param: return ObjectId | Return request detail | working |
| PATCH | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `updateReturnRequestController` / return service | Param: return ObjectId; body: return request fields | Updated return request | working |
| DELETE | `/api/returns/:id` | Admin: `super_admin`, `store_admin` | `deleteReturnRequestController` / return service | Param: return ObjectId | Deleted return request | working |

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

Product create/update now accepts structured `attributes`, customer-selectable `options`, and embedded `variants` while preserving legacy `sizes` and `colors`. Cart add accepts optional `selectedOptions` and `selectedVariantId`; cart update/remove can target the option signature; checkout/order item snapshots preserve readable selected option labels, variant ID/title, SKU, and variant-derived price/image. Checkout totals now calculate delivery from store settings (`deliveryFee` and `freeDeliveryThreshold`) instead of trusting a customer-submitted delivery fee.

## P1: Reviews / Testimonials

**Module status:** Retest Required

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| POST | `/api/reviews` | Public | `createReviewController` / `createReview` | Body: product, customer, rating, comment/testimonial fields | Created review pending moderation | working |
| GET | `/api/reviews/testimonials` | Public | `listPublicTestimonialsController` / `listPublicTestimonials` | Optional query: `limit` up to 12 | Approved and featured reviews for storefront testimonial sections | untested |
| GET | `/api/reviews/product/:productId` | Public | `listProductReviewsController` / `listProductReviews` | Param: product ObjectId; pagination/status query | Reviews for a product | working |
| GET | `/api/reviews` | Admin: `super_admin`, `store_admin` | `listReviewsController` / `listReviews` | Pagination query, optional `product`, `status` | Review list and pagination for admin moderation | working |
| GET | `/api/reviews/:id` | Admin: `super_admin`, `store_admin` | `getReviewController` / `getReviewById` | Param: review ObjectId | Review detail | working |
| PATCH | `/api/reviews/:id` | Admin: `super_admin`, `store_admin` | `updateReviewController` / `updateReview` | Param: review ObjectId; editable review fields except product/status | Updated review | working |
| PATCH | `/api/reviews/:id/status` | Admin: `super_admin`, `store_admin` | `updateReviewStatusController` / `updateReviewStatus` | Param: review ObjectId; body: `status` | Updated review status | working |
| DELETE | `/api/reviews/:id` | Admin: `super_admin`, `store_admin` | `deleteReviewController` / `deleteReview` | Param: review ObjectId | Deleted review | working |

## P1: Announcement Bar

**Module status:** Retest Required

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/cms/announcement-bar` | Public | `getPublicAnnouncementBarController` / announcement bar service | None | Public `settings` and active valid `items` sorted by display order, including close/position and badge fields | untested |
| GET | `/api/cms/announcement-bar/settings` | Admin: `super_admin`, `store_admin` | `getAnnouncementBarSettingsController` / announcement bar service | None | Current announcement bar settings; creates defaults when missing | untested |
| PATCH | `/api/cms/announcement-bar/settings` | Admin: `super_admin`, `store_admin` | `updateAnnouncementBarSettingsController` / announcement bar service | Body: announcement bar design/behavior settings, including `isFullWidth`, `showCloseButton`, `rememberClose`, and `position` | Updated `settings` | untested |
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

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/cms/pages/:pageKey/sections/hero` | Admin: `super_admin`, `store_admin` | `getHeroSectionController` / hero section service | Param: `pageKey`; creates default `home/hero` config if missing | Full admin hero configuration | untested |
| PATCH | `/api/cms/pages/:pageKey/sections/hero` | Admin: `super_admin`, `store_admin` | `updateHeroSectionController` / hero section service | Param: `pageKey`; body: hero status, layout, content, media, image quality metadata, buttons/targets, mobile content, design, slider, schedule, SEO fields | Updated hero configuration | untested |
| GET | `/api/cms/public/pages/:pageKey/sections/hero` | Public | `getPublicHeroSectionController` / hero section service | Param: `pageKey`; schedule/status applied | Active public hero data only, including content, media, mobile content, buttons, design, slider, and device visibility | working |

## P1: Navigation Builder

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/navigation` | Public | `listNavigationItemsController` / navigation service | Pagination query, optional `location`, `isActive`, `parentId`, `search` | Navigation items and pagination | untested |
| GET | `/api/navigation/active` | Public | `listActiveNavigationItemsController` / navigation service | Query: optional `location` | Active navigation items | untested |
| GET | `/api/navigation/:id` | Public | `getNavigationItemByIdController` / navigation service | Param: navigation item ObjectId | Navigation item detail | untested |
| POST | `/api/navigation` | Admin: `super_admin`, `store_admin` | `createNavigationItemController` / navigation service | Body: label, location, link type/value including `dropdown`, `collection`, `category`, `product`, `page`, `custom`, parent, sort/status fields | Created navigation item | untested |
| PATCH | `/api/navigation/:id/status` | Admin: `super_admin`, `store_admin` | `updateNavigationItemStatusController` / navigation service | Param: navigation item ObjectId; body: `isActive` | Updated navigation item status | untested |
| PATCH | `/api/navigation/:id` | Admin: `super_admin`, `store_admin` | `updateNavigationItemController` / navigation service | Param: navigation item ObjectId; body: editable navigation fields | Updated navigation item | untested |
| DELETE | `/api/navigation/:id` | Admin: `super_admin`, `store_admin` | `deleteNavigationItemController` / navigation service | Param: navigation item ObjectId | Deleted navigation item | untested |

## P1: Page Sections

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/page-sections` | Public | `listPageSectionsController` / page section service | Pagination query, optional `pageKey`, `type`, `isActive`, `search` | Page sections and pagination | untested |
| GET | `/api/page-sections/active` | Public | `listActivePageSectionsController` / page section service | Query: optional `pageKey` | Active page sections | untested |
| GET | `/api/page-sections/:id` | Public | `getPageSectionByIdController` / page section service | Param: page section ObjectId | Page section detail | untested |
| POST | `/api/page-sections` | Admin: `super_admin`, `store_admin` | `createPageSectionController` / page section service | Body: page key, type, content, data source, links, layout, sort/status fields | Created page section | untested |
| PATCH | `/api/page-sections/:id/status` | Admin: `super_admin`, `store_admin` | `updatePageSectionStatusController` / page section service | Param: page section ObjectId; body: `isActive` | Updated page section status | untested |
| PATCH | `/api/page-sections/:id` | Admin: `super_admin`, `store_admin` | `updatePageSectionController` / page section service | Param: page section ObjectId; body: editable section fields | Updated page section | untested |
| DELETE | `/api/page-sections/:id` | Admin: `super_admin`, `store_admin` | `deletePageSectionController` / page section service | Param: page section ObjectId | Deleted page section | untested |

## P1: Collections

**Module status:** Ready for Postman Testing

| Method | Path | Auth/RBAC requirement | Controller / Service | Request body/query/params | Response summary | Endpoint status |
|---|---|---|---|---|---|---|
| GET | `/api/collections` | Public | `listCollectionsController` / collection service | Pagination query, optional `search`, `isActive`, `sourceType` | Collections and pagination | untested |
| GET | `/api/collections/slug/:slug` | Public | `getCollectionBySlugController` / collection service | Param: collection slug; pagination query; optional `sort`, `search`, `minPrice`, `maxPrice`, `size`, `color`, `category`, `inStockOnly`, `tag`, `attribute` | Collection with filtered/sorted products and pagination | working |
| GET | `/api/collections/:id` | Public | `getCollectionController` / collection service | Param: collection ObjectId | Collection detail | untested |
| POST | `/api/collections` | Admin: `super_admin`, `store_admin` | `createCollectionController` / collection service | Body: collection page fields, source type, linked category/products/tags, filter rules, SEO fields, display settings | Created collection | untested |
| PATCH | `/api/collections/:id` | Admin: `super_admin`, `store_admin` | `updateCollectionController` / collection service | Param: collection ObjectId; body: editable collection page/source/filter/SEO/display fields | Updated collection | untested |
| DELETE | `/api/collections/:id` | Admin: `super_admin`, `store_admin` | `deleteCollectionController` / collection service | Param: collection ObjectId | Deleted collection | untested |

## Next API Control Priority

1. Run the synced Postman folders added on 2026-06-20: Product Attributes / Options, Announcement Bar Builder, Hero Section Builder, Navigation Builder, Page Sections, and Collections.
2. Retest expanded `/api/settings` Product Detail Page Builder fields.
3. Retest product update/delete with attributes, options, and variants after the E2E create/list/get path passed.
4. Retest cart update/remove with `selectedOptions` option signatures.
5. Retest checkout/order snapshots in Postman for selected options, variant title, SKU, price, image, payment-method availability, and store-controlled delivery fee.
