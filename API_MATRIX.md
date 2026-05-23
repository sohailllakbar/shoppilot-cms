# ShopPilot CMS API Matrix

This matrix documents the current backend API surface from route, controller, service, and validation inspection. It is intended as a planning and Postman testing reference before adding more features.

## High Priority Follow-Ups

1. Decide whether `POST /api/uploads/image` should require admin authentication. It is currently public.
2. Align RBAC terminology between documentation and code. Project docs mention `admin`, `manager`, and `staff`; current API code uses `super_admin`, `store_admin`, and `customer`.
3. Confirm whether public create routes are intentional for `POST /api/orders`, `POST /api/reviews`, and `POST /api/returns`.
4. Build and run a Postman collection against a seeded database. Endpoints are implemented in code, but this matrix does not represent runtime test results.

## Recommended Postman Dependency Order

1. Auth
2. Categories
3. Products
4. Cart
5. Checkout
6. Orders
7. Invoices
8. Payments
9. Returns
10. CMS modules

## Status Legend

- `implemented`: Route, controller, service, and validation are present.
- `partial`: Route exists but has an open implementation, security, environment, or policy concern.
- `needs testing`: Should be validated in Postman/runtime before considering stable.
- `missing`: Expected endpoint is not present.

## Response Format

Most API success responses use:

```json
{
  "success": true,
  "message": "Operation message",
  "data": {}
}
```

## Auth Notes

- Public endpoints do not require an Authorization header.
- Authenticated endpoints require `Authorization: Bearer <token>`.
- Admin-only endpoints currently authorize `super_admin` and `store_admin`.

## Health

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/health` | Public | Check API and database health. | None. | Service name, API status, database status, timestamp. | implemented | Expect 200 with `status: ok`. | - |

## Auth

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/auth/register` | Public, development-only | Bootstrap a user account. | Body: `name`, `email`, `password`, optional `role`. | `token`, safe `user`. | partial | In development, create admin and customer users. | `admin_token` or `customer_token` |
| POST | `/api/auth/login` | Public | Authenticate an existing user. | Body: `email`, `password`. | `token`, safe `user`. | implemented | Login with admin and customer credentials. | `admin_token` or `customer_token` |
| GET | `/api/auth/me` | Authenticated | Fetch the current authenticated user. | None. | Safe `user`. | implemented | Call with saved bearer token. | - |

## Categories

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/categories` | Public | List categories. | Query: pagination. | Categories and pagination. | implemented | List after creating a category. | `category_id` |
| GET | `/api/categories/:id` | Public | Fetch one category. | Params: category ID. | Category. | implemented | Fetch saved `category_id`. | - |
| POST | `/api/categories` | Admin | Create a category. | Body: `name`, `slug`, optional `description`, `image`, `isActive`, `sortOrder`. | Created category. | implemented | Create a test category. | `category_id` |
| PATCH | `/api/categories/:id` | Admin | Update a category. | Params: category ID. Body: one or more category fields. | Updated category. | implemented | Update name or sort order. | - |
| DELETE | `/api/categories/:id` | Admin | Delete a category. | Params: category ID. | Deleted category or success message. | implemented | Delete disposable category. | - |

## Products

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/products` | Public | List products. | Query: pagination, `category`, `isActive`, `isFeatured`. | Products and pagination. | implemented | Filter by saved `category_id`. | `product_id` |
| GET | `/api/products/:id` | Public | Fetch one product. | Params: product ID. | Product. | implemented | Fetch saved `product_id`. | - |
| POST | `/api/products` | Admin | Create a product. | Body: `name`, `slug`, `category`, `price`, `sku`, optional descriptions, images, sizes, colors, stock, tags, flags, SEO fields. | Created product. | implemented | Create product using `category_id`. | `product_id` |
| PATCH | `/api/products/:id` | Admin | Update a product. | Params: product ID. Body: one or more product fields. | Updated product. | implemented | Update price, stock, or featured status. | - |
| DELETE | `/api/products/:id` | Admin | Delete a product. | Params: product ID. | Deleted product or success message. | implemented | Delete disposable product. | - |

## Cart

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/cart` | Authenticated | Add a product to cart. | Body: `product`, `quantity`. | Cart. | implemented | Add saved `product_id`. | - |
| GET | `/api/cart` | Authenticated | Fetch current user's cart. | None. | Cart. | implemented | Fetch cart after adding item. | - |
| DELETE | `/api/cart` | Authenticated | Clear current user's cart. | None. | Cart or success message. | implemented | Clear cart. | - |
| PATCH | `/api/cart/:productId` | Authenticated | Update cart item quantity. | Params: product ID. Body: `quantity`. | Cart. | implemented | Change quantity to 2, then 0. | - |
| DELETE | `/api/cart/:productId` | Authenticated | Remove product from cart. | Params: product ID. | Cart. | implemented | Remove saved `product_id`. | - |

## Checkout

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/checkout/summary` | Authenticated | Calculate checkout summary from cart. | Body: optional `couponCode`, optional `deliveryFee`. | Checkout totals and discount summary. | implemented | Add cart item, then request summary. | - |
| POST | `/api/checkout` | Authenticated | Complete checkout from cart. | Body: customer name, email, phone, shipping address, optional coupon, delivery fee, payment method. | Checkout result and order. | implemented | Complete checkout after cart setup. | `order_id` |

## Orders

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/orders` | Public | Create an order directly. | Body: customer details, shipping address, items, fees, discount, total, payment method/status, order status. | Created order. | implemented | Create direct order with `product_id`. | `order_id` |
| GET | `/api/orders` | Admin | List orders. | Query: pagination, optional status. | Orders and pagination. | implemented | List orders as admin. | `order_id` |
| GET | `/api/orders/:id` | Admin | Fetch one order. | Params: order ID. | Order. | implemented | Fetch saved `order_id`. | - |
| PATCH | `/api/orders/:id/status` | Admin | Update order status. | Params: order ID. Body: `status`. | Updated order. | implemented | Move pending order to processing. | - |
| DELETE | `/api/orders/:id` | Admin | Delete order. | Params: order ID. | Success message. | implemented | Delete disposable order. | - |

## Coupons

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/coupons/validate` | Public | Validate and apply a coupon. | Body: coupon code and order/cart amount context. | Coupon validation and discount result. | implemented | Validate an active coupon. | - |
| GET | `/api/coupons` | Admin | List coupons. | Query: pagination and filters. | Coupons and pagination. | implemented | List coupons as admin. | `coupon_id` |
| GET | `/api/coupons/:id` | Admin | Fetch one coupon. | Params: coupon ID. | Coupon. | implemented | Fetch saved `coupon_id`. | - |
| POST | `/api/coupons` | Admin | Create a coupon. | Body: code, type, value, limits, dates, status fields. | Created coupon. | implemented | Create test coupon. | `coupon_id` |
| PATCH | `/api/coupons/:id` | Admin | Update a coupon. | Params: coupon ID. Body: one or more coupon fields. | Updated coupon. | implemented | Disable or change coupon value. | - |
| DELETE | `/api/coupons/:id` | Admin | Delete a coupon. | Params: coupon ID. | Success message. | implemented | Delete test coupon. | - |

## Wishlist

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/wishlist` | Authenticated | Add product to wishlist. | Body: `product`. | Wishlist item. | implemented | Add saved `product_id`. | - |
| GET | `/api/wishlist` | Authenticated | Fetch current user's wishlist. | None. | Wishlist items. | implemented | Fetch wishlist after adding item. | - |
| DELETE | `/api/wishlist` | Authenticated | Clear wishlist. | None. | Success message. | implemented | Clear wishlist. | - |
| DELETE | `/api/wishlist/:productId` | Authenticated | Remove product from wishlist. | Params: product ID. | Success message. | implemented | Remove saved `product_id`. | - |

## Customers

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/customers/summary` | Admin | Fetch customer metrics. | Query: date/filter fields. | Customer summary. | implemented | Fetch dashboard summary. | - |
| GET | `/api/customers/email/:email` | Admin | Find customer by email. | Params: email. | Customer. | implemented | Fetch known customer email. | `customer_id` |
| GET | `/api/customers` | Admin | List customers. | Query: pagination and filters. | Customers and pagination. | implemented | List customers as admin. | `customer_id` |
| GET | `/api/customers/:id/orders` | Admin | Fetch customer orders. | Params: customer ID. | Orders. | implemented | Fetch orders for saved customer. | `order_id` |
| GET | `/api/customers/:id/invoices` | Admin | Fetch customer invoices. | Params: customer ID. | Invoices. | implemented | Fetch invoices for saved customer. | `invoice_id` |
| GET | `/api/customers/:id/returns` | Admin | Fetch customer returns. | Params: customer ID. | Return/refund requests. | implemented | Fetch returns for saved customer. | `return_id` |
| GET | `/api/customers/:id/reviews` | Admin | Fetch customer reviews. | Params: customer ID. | Reviews. | implemented | Fetch reviews for saved customer. | - |
| GET | `/api/customers/:id/activity` | Admin | Fetch customer activity. | Params: customer ID. Query: activity filters. | Activity records. | implemented | Fetch customer activity. | - |
| PATCH | `/api/customers/:id/status` | Admin | Update customer status. | Params: customer ID. Body: status fields. | Updated customer. | implemented | Toggle customer status. | - |
| GET | `/api/customers/:id` | Admin | Fetch one customer. | Params: customer ID. | Customer. | implemented | Fetch saved `customer_id`. | - |
| PATCH | `/api/customers/:id` | Admin | Update customer. | Params: customer ID. Body: customer fields. | Updated customer. | implemented | Update customer profile fields. | - |

## Inventory

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/inventory` | Admin | Create inventory record. | Body: product, stock, reserved stock, threshold, status fields. | Inventory record. | implemented | Create inventory for `product_id`. | - |
| GET | `/api/inventory` | Admin | List inventory. | Query: pagination and filters. | Inventory records and pagination. | implemented | List inventory as admin. | `product_id` |
| GET | `/api/inventory/low-stock` | Admin | List low-stock inventory. | Query: threshold/filter fields. | Inventory records and count. | implemented | Seed low stock and fetch. | - |
| GET | `/api/inventory/out-of-stock` | Admin | List out-of-stock inventory. | Query: filter fields. | Inventory records and count. | implemented | Seed zero stock and fetch. | - |
| GET | `/api/inventory/product/:productId` | Admin | Fetch inventory by product. | Params: product ID. | Inventory record. | implemented | Fetch inventory for `product_id`. | - |
| GET | `/api/inventory/:id/history` | Admin | Fetch inventory history. | Params: inventory ID. Query: pagination. | History and pagination. | implemented | Adjust stock, then fetch history. | - |
| PATCH | `/api/inventory/:id/adjust` | Admin | Adjust stock. | Body: quantity, reason, note fields. | Inventory and history. | implemented | Adjust stock up and down. | - |
| PATCH | `/api/inventory/:id/restock` | Admin | Restock inventory. | Body: quantity, reason, note fields. | Inventory and history. | implemented | Restock item. | - |
| PATCH | `/api/inventory/:id/reserve` | Admin | Reserve stock. | Body: quantity, reason, note fields. | Inventory and history. | implemented | Reserve stock. | - |
| PATCH | `/api/inventory/:id/release` | Admin | Release reserved stock. | Body: quantity, reason, note fields. | Inventory and history. | implemented | Release reserved stock. | - |
| PATCH | `/api/inventory/:id/status` | Admin | Update inventory status. | Body: status fields. | Inventory and history. | implemented | Toggle inventory status. | - |
| GET | `/api/inventory/:id` | Admin | Fetch one inventory record. | Params: inventory ID. | Inventory record. | implemented | Fetch inventory ID. | - |
| PATCH | `/api/inventory/:id` | Admin | Update inventory record. | Body: inventory fields. | Updated inventory. | implemented | Update threshold. | - |
| DELETE | `/api/inventory/:id` | Admin | Delete inventory record. | Query: optional `force`. | Success message. | implemented | Delete empty inventory or force delete test record. | - |

## Invoices

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/invoices` | Admin | Create invoice. | Body: customer/order/items/totals/payment fields. | Created invoice. | implemented | Create invoice for `order_id`. | `invoice_id` |
| GET | `/api/invoices` | Admin | List invoices. | Query: pagination and filters. | Invoices, pagination, summary. | implemented | List invoices as admin. | `invoice_id` |
| GET | `/api/invoices/summary` | Admin | Fetch invoice metrics. | Query: optional date range. | Summary and recent invoices. | implemented | Fetch invoice summary. | - |
| GET | `/api/invoices/number/:invoiceNumber` | Admin | Fetch invoice by number. | Params: invoice number. | Invoice. | implemented | Fetch created invoice by number. | - |
| GET | `/api/invoices/order/:orderId` | Admin | Fetch invoices for order. | Params: order ID. | Invoices. | implemented | Fetch by saved `order_id`. | `invoice_id` |
| GET | `/api/invoices/:id` | Admin | Fetch one invoice. | Params: invoice ID. | Invoice. | implemented | Fetch saved `invoice_id`. | - |
| PATCH | `/api/invoices/:id` | Admin | Update invoice. | Body: invoice fields. | Updated invoice. | implemented | Update invoice fields. | - |
| PATCH | `/api/invoices/:id/status` | Admin | Update invoice status. | Body: `invoiceStatus`, optional reason and note. | Invoice and history. | implemented | Mark invoice issued or sent. | - |
| PATCH | `/api/invoices/:id/mark-paid` | Admin | Record invoice payment. | Body: amount paid, payment method, reference, note. | Invoice and history. | implemented | Mark invoice paid. | `payment_id` |
| PATCH | `/api/invoices/:id/mark-unpaid` | Admin | Mark invoice unpaid. | Body: optional reason and note. | Invoice and history. | implemented | Mark invoice unpaid. | - |
| PATCH | `/api/invoices/:id/cancel` | Admin | Cancel invoice. | Body: cancellation reason and optional note. | Invoice and history. | implemented | Cancel unpaid invoice. | - |
| DELETE | `/api/invoices/:id` | Admin | Delete invoice. | Query: optional `force`. | Success message. | implemented | Delete draft invoice. | - |

## Payments

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/payments` | Admin | Create payment transaction. | Body: order ID, invoice ID, amount, method, status, reference fields. | Created payment. | implemented | Create payment for order or invoice. | `payment_id` |
| GET | `/api/payments` | Admin | List payments. | Query: pagination and filters. | Payments, pagination, summary. | implemented | List payments as admin. | `payment_id` |
| GET | `/api/payments/summary` | Admin | Fetch payment metrics. | Query: optional date range. | Payment summary. | implemented | Fetch payment summary. | - |
| GET | `/api/payments/order/:orderId` | Admin | Fetch payments by order. | Params: order ID. | Payments. | implemented | Fetch by saved `order_id`. | `payment_id` |
| GET | `/api/payments/invoice/:invoiceId` | Admin | Fetch payments by invoice. | Params: invoice ID. | Payments. | implemented | Fetch by saved `invoice_id`. | `payment_id` |
| GET | `/api/payments/:id` | Admin | Fetch one payment. | Params: payment ID. | Payment. | implemented | Fetch saved `payment_id`. | - |
| GET | `/api/payments/:id/history` | Admin | Fetch payment history. | Params: payment ID. Query: pagination. | History and pagination. | implemented | Update payment, then fetch history. | - |
| PATCH | `/api/payments/:id` | Admin | Update payment transaction. | Body: payment fields. | Updated payment. | implemented | Update payment reference. | - |
| PATCH | `/api/payments/:id/status` | Admin | Update payment status. | Body: payment status, reason, note. | Payment and history. | implemented | Change payment status. | - |
| PATCH | `/api/payments/:id/mark-paid` | Admin | Mark payment paid. | Body: paid date/reference/note fields. | Payment and history. | implemented | Mark payment paid. | - |
| PATCH | `/api/payments/:id/mark-failed` | Admin | Mark payment failed. | Body: failure reason and note. | Payment and history. | implemented | Mark payment failed. | - |
| PATCH | `/api/payments/:id/mark-refunded` | Admin | Mark payment refunded. | Body: refunded amount, reference, note. | Payment and history. | implemented | Refund payment. | - |
| DELETE | `/api/payments/:id` | Admin | Delete payment transaction. | Query: optional `force`. | Success message. | implemented | Delete unpaid test payment. | - |

## Returns

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/returns` | Public | Create return/refund request. | Body: order ID, invoice ID, customer info, items, reason, requested amounts. | Created return request. | implemented | Create return for `order_id`. | `return_id` |
| GET | `/api/returns` | Admin | List return requests. | Query: pagination and filters. | Requests, pagination, summary. | implemented | List returns as admin. | `return_id` |
| GET | `/api/returns/summary` | Admin | Fetch return metrics. | Query: optional date range. | Summary and recent requests. | implemented | Fetch return summary. | - |
| GET | `/api/returns/order/:orderId` | Admin | Fetch returns by order. | Params: order ID. | Requests. | implemented | Fetch by saved `order_id`. | `return_id` |
| GET | `/api/returns/customer/:email` | Admin | Fetch returns by customer email. | Params: customer email. | Requests. | implemented | Fetch by customer email. | `return_id` |
| GET | `/api/returns/:id` | Admin | Fetch one return request. | Params: return ID. | Return request. | implemented | Fetch saved `return_id`. | - |
| PATCH | `/api/returns/:id` | Admin | Update return request. | Body: return request fields. | Updated request. | implemented | Update admin notes. | - |
| PATCH | `/api/returns/:id/status` | Admin | Update return status. | Body: request status, reason, note. | Request and history. | implemented | Move return status. | - |
| PATCH | `/api/returns/:id/approve` | Admin | Approve return request. | Body: approved refund amount, refund method, restock flag, note. | Request and history. | implemented | Approve pending return. | - |
| PATCH | `/api/returns/:id/reject` | Admin | Reject return request. | Body: rejection reason, admin notes, note. | Request and history. | implemented | Reject pending return. | - |
| PATCH | `/api/returns/:id/mark-received` | Admin | Mark returned item received. | Body: item condition, restock flag, admin notes, note. | Request and history. | implemented | Receive approved return. | - |
| PATCH | `/api/returns/:id/mark-refunded` | Admin | Mark return refunded. | Body: refunded amount, refund method, reference, admin notes, note. | Request and history. | implemented | Refund approved return. | - |
| DELETE | `/api/returns/:id` | Admin | Delete return request. | Query: optional `force`. | Success message. | implemented | Delete disposable return. | - |

## Reviews

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/reviews` | Public | Create product review. | Body: product, customer/rating/comment/status fields. | Created review. | implemented | Review saved `product_id`. | - |
| GET | `/api/reviews/product/:productId` | Public | List reviews for product. | Params: product ID. Query: pagination. | Reviews and pagination. | implemented | Fetch product reviews. | - |
| GET | `/api/reviews` | Admin | List all reviews. | Query: pagination and filters. | Reviews and pagination. | implemented | List reviews as admin. | - |
| GET | `/api/reviews/:id` | Admin | Fetch one review. | Params: review ID. | Review. | implemented | Fetch review ID. | - |
| PATCH | `/api/reviews/:id` | Admin | Update review. | Body: review fields. | Updated review. | implemented | Edit review/admin fields. | - |
| PATCH | `/api/reviews/:id/status` | Admin | Moderate review. | Body: status or approval fields. | Updated review. | implemented | Approve or reject review. | - |
| DELETE | `/api/reviews/:id` | Admin | Delete review. | Params: review ID. | Success message. | implemented | Delete test review. | - |

## Banners

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/banners` | Public | List banners. | Query: pagination and filters. | Banners and pagination. | implemented | List banners. | - |
| GET | `/api/banners/active` | Public | List active banners. | Query: placement/filter fields. | Active banners. | implemented | Fetch active banners. | - |
| GET | `/api/banners/:id` | Public | Fetch one banner. | Params: banner ID. | Banner. | implemented | Fetch banner ID. | - |
| POST | `/api/banners` | Admin | Create banner. | Body: title, image, link, placement, dates, status fields. | Created banner. | implemented | Create test banner. | - |
| PATCH | `/api/banners/:id/status` | Admin | Update banner status. | Body: status or active flag. | Updated banner. | implemented | Toggle active status. | - |
| PATCH | `/api/banners/:id` | Admin | Update banner. | Body: banner fields. | Updated banner. | implemented | Update image or link. | - |
| DELETE | `/api/banners/:id` | Admin | Delete banner. | Params: banner ID. | Success message. | implemented | Delete test banner. | - |

## Pages

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/pages` | Public | List CMS pages. | Query: pagination and filters. | Pages and pagination. | implemented | List pages. | - |
| GET | `/api/pages/slug/:slug` | Public | Fetch page by slug. | Params: page slug. | Page. | implemented | Fetch known slug. | - |
| GET | `/api/pages/:id` | Public | Fetch one page. | Params: page ID. | Page. | implemented | Fetch page ID. | - |
| POST | `/api/pages` | Admin | Create CMS page. | Body: title, slug, content, status, SEO fields. | Created page. | implemented | Create test page. | - |
| PATCH | `/api/pages/:id/status` | Admin | Update page status. | Body: status or publish flag. | Updated page. | implemented | Publish or unpublish page. | - |
| PATCH | `/api/pages/:id` | Admin | Update page. | Body: page fields. | Updated page. | implemented | Update page content. | - |
| DELETE | `/api/pages/:id` | Admin | Delete page. | Params: page ID. | Success message. | implemented | Delete test page. | - |

## FAQs

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/faqs` | Public | List FAQs. | Query: pagination and filters. | FAQs and pagination. | implemented | List FAQs. | - |
| GET | `/api/faqs/active` | Public | List active FAQs. | Query: category/filter fields. | Active FAQs. | implemented | Fetch active FAQs. | - |
| GET | `/api/faqs/:id` | Public | Fetch one FAQ. | Params: FAQ ID. | FAQ. | implemented | Fetch FAQ ID. | - |
| POST | `/api/faqs` | Admin | Create FAQ. | Body: question, answer, category, sort/status fields. | Created FAQ. | implemented | Create test FAQ. | - |
| PATCH | `/api/faqs/:id/status` | Admin | Update FAQ status. | Body: status or active flag. | Updated FAQ. | implemented | Toggle active status. | - |
| PATCH | `/api/faqs/:id` | Admin | Update FAQ. | Body: FAQ fields. | Updated FAQ. | implemented | Update FAQ answer. | - |
| DELETE | `/api/faqs/:id` | Admin | Delete FAQ. | Params: FAQ ID. | Success message. | implemented | Delete test FAQ. | - |

## Newsletter

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/newsletter/subscribe` | Public | Subscribe email. | Body: email and optional name/source fields. | Subscriber. | implemented | Subscribe a new email. | - |
| PATCH | `/api/newsletter/unsubscribe` | Public | Unsubscribe email. | Body: email and optional reason fields. | Subscriber or success message. | implemented | Unsubscribe test email. | - |
| GET | `/api/newsletter/subscribers/active` | Admin | List active subscribers. | Query: filter fields. | Subscribers. | implemented | Fetch active subscribers. | - |
| GET | `/api/newsletter/subscribers` | Admin | List subscribers. | Query: pagination and filters. | Subscribers and pagination. | implemented | List subscribers as admin. | - |
| GET | `/api/newsletter/subscribers/:id` | Admin | Fetch one subscriber. | Params: subscriber ID. | Subscriber. | implemented | Fetch subscriber ID. | - |
| PATCH | `/api/newsletter/subscribers/:id/status` | Admin | Update subscriber status. | Body: status or active flag. | Updated subscriber. | implemented | Toggle subscriber status. | - |
| PATCH | `/api/newsletter/subscribers/:id` | Admin | Update subscriber. | Body: subscriber fields. | Updated subscriber. | implemented | Update name or tags. | - |
| DELETE | `/api/newsletter/subscribers/:id` | Admin | Delete subscriber. | Params: subscriber ID. | Success message. | implemented | Delete test subscriber. | - |

## Contact

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/contact/messages` | Public | Submit contact message. | Body: name, email, subject, message, optional metadata fields. | Created message. | implemented | Submit contact form. | - |
| GET | `/api/contact/messages` | Admin | List contact messages. | Query: pagination and filters. | Messages and pagination. | implemented | List inbox as admin. | - |
| GET | `/api/contact/messages/:id` | Admin | Fetch one contact message. | Params: message ID. | Message. | implemented | Fetch message ID. | - |
| PATCH | `/api/contact/messages/:id` | Admin | Update contact message. | Body: message/admin fields. | Updated message. | implemented | Update notes. | - |
| PATCH | `/api/contact/messages/:id/read` | Admin | Mark contact message read. | Body: read fields if supplied. | Updated message. | implemented | Mark message read. | - |
| PATCH | `/api/contact/messages/:id/status` | Admin | Update contact message status. | Body: status. | Updated message. | implemented | Open or close message. | - |
| PATCH | `/api/contact/messages/:id/priority` | Admin | Update contact message priority. | Body: priority. | Updated message. | implemented | Set high priority. | - |
| PATCH | `/api/contact/messages/:id/assign` | Admin | Assign contact message. | Body: assignee/admin ID fields. | Updated message. | implemented | Assign to admin. | - |
| DELETE | `/api/contact/messages/:id` | Admin | Delete contact message. | Params: message ID. | Success message. | implemented | Delete test message. | - |

## Settings

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/settings` | Public | Fetch store settings. | None. | Store settings. | implemented | Fetch settings. | - |
| PATCH | `/api/settings` | Admin | Update store settings. | Body: one or more store settings fields. | Updated settings. | implemented | Update store name or socials. | - |
| POST | `/api/settings/reset` | Admin | Reset store settings. | None. | Reset settings. | implemented | Run only in test environment. | - |

## Shipping

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/shipping/zones/active` | Public | List active shipping zones. | Query: filter fields. | Active zones. | implemented | Fetch active zones. | - |
| POST | `/api/shipping/check-availability` | Public | Check delivery availability. | Body: city/address/postal context. | Availability result. | implemented | Check target city. | - |
| POST | `/api/shipping/calculate` | Public | Calculate shipping fee. | Body: destination/order amount/items context. | Shipping fee result. | implemented | Calculate shipping for cart total. | - |
| GET | `/api/shipping/city/:city` | Public | Fetch shipping zone by city. | Params: city. | Shipping zone. | implemented | Fetch known city. | - |
| POST | `/api/shipping/zones` | Admin | Create shipping zone. | Body: zone, city, rates, rules, status fields. | Created zone. | implemented | Create test zone. | - |
| GET | `/api/shipping/zones` | Admin | List shipping zones. | Query: pagination and filters. | Zones and pagination. | implemented | List zones as admin. | - |
| GET | `/api/shipping/zones/:id` | Admin | Fetch one shipping zone. | Params: zone ID. | Zone. | implemented | Fetch zone ID. | - |
| PATCH | `/api/shipping/zones/:id/status` | Admin | Update shipping zone status. | Body: `isActive`. | Updated zone. | implemented | Toggle active status. | - |
| PATCH | `/api/shipping/zones/:id` | Admin | Update shipping zone. | Body: zone fields. | Updated zone. | implemented | Update rate or city list. | - |
| DELETE | `/api/shipping/zones/:id` | Admin | Delete shipping zone. | Params: zone ID. | Success message. | implemented | Delete test zone. | - |

## Tax

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/tax/rules/active` | Public | List active tax rules. | Query: filter fields. | Active rules. | implemented | Fetch active tax rules. | - |
| POST | `/api/tax/calculate` | Public | Calculate tax. | Body: amount/items/location/tax context. | Tax calculation result. | implemented | Calculate tax for sample cart. | - |
| POST | `/api/tax/checkout-preview` | Public | Calculate checkout tax preview. | Body: amount/items/location/tax context. | Checkout tax preview. | implemented | Preview checkout tax. | - |
| GET | `/api/tax/summary` | Admin | Fetch tax metrics. | None. | Tax summary. | implemented | Fetch tax summary. | - |
| POST | `/api/tax/rules` | Admin | Create tax rule. | Body: name, slug, calculation type, rate/fixed amount, scope, dates, status. | Created rule. | implemented | Create test tax rule. | - |
| GET | `/api/tax/rules` | Admin | List tax rules. | Query: pagination and filters. | Rules, pagination, summary. | implemented | List tax rules as admin. | - |
| GET | `/api/tax/rules/:id` | Admin | Fetch one tax rule. | Params: rule ID. | Rule. | implemented | Fetch rule ID. | - |
| PATCH | `/api/tax/rules/:id/status` | Admin | Update tax rule status. | Body: `isActive`. | Updated rule. | implemented | Toggle active status. | - |
| PATCH | `/api/tax/rules/:id` | Admin | Update tax rule. | Body: tax rule fields. | Updated rule. | implemented | Update tax rate. | - |
| DELETE | `/api/tax/rules/:id` | Admin | Delete tax rule. | Params: rule ID. | Success message. | implemented | Delete test rule. | - |

## Notifications

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/notifications` | Admin | Create notification. | Body: title, message, type, recipient/role, priority, expiry fields. | Created notification. | implemented | Create notification. | - |
| GET | `/api/notifications` | Admin | List notifications. | Query: pagination and filters. | Notifications, pagination, summary. | implemented | List notifications as admin. | - |
| GET | `/api/notifications/my` | Admin | List notifications for current admin. | Query: pagination and filters. | Notifications and pagination. | implemented | Fetch current user's notifications. | - |
| GET | `/api/notifications/unread` | Admin | List unread notifications. | Query: filter fields. | Unread notifications and count. | implemented | Fetch unread notifications. | - |
| PATCH | `/api/notifications/mark-all-read` | Admin | Mark notifications as read. | Query: scope filters. | Modified count/result. | implemented | Mark all current user notifications read. | - |
| DELETE | `/api/notifications/read/clear` | Admin | Clear read notifications. | Query: scope filters. | Deleted count/result. | implemented | Clear read notifications. | - |
| PATCH | `/api/notifications/:id/read` | Admin | Mark one notification read. | Params: notification ID. | Updated notification. | implemented | Mark one read. | - |
| PATCH | `/api/notifications/:id/unread` | Admin | Mark one notification unread. | Params: notification ID. | Updated notification. | implemented | Mark one unread. | - |
| GET | `/api/notifications/:id` | Admin | Fetch one notification. | Params: notification ID. | Notification. | implemented | Fetch notification ID. | - |
| PATCH | `/api/notifications/:id` | Admin | Update notification. | Body: notification fields. | Updated notification. | implemented | Update priority. | - |
| DELETE | `/api/notifications/:id` | Admin | Delete notification. | Params: notification ID. | Success message. | implemented | Delete notification. | - |

## Analytics

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| GET | `/api/analytics/overview` | Admin | Fetch dashboard overview. | None. | Overview metrics. | implemented | Fetch overview as admin. | - |
| GET | `/api/analytics/sales` | Admin | Fetch sales analytics. | Query: date/group fields. | Sales metrics. | implemented | Fetch date range. | - |
| GET | `/api/analytics/orders` | Admin | Fetch order analytics. | None. | Order metrics. | implemented | Fetch order stats. | - |
| GET | `/api/analytics/products` | Admin | Fetch product analytics. | Query: product analytics filters. | Product metrics. | implemented | Fetch product stats. | `product_id` |
| GET | `/api/analytics/recent-activity` | Admin | Fetch recent activity. | Query: limit/type filters. | Recent activity. | implemented | Fetch recent activity. | - |

## Uploads

| Method | Path | Auth | Purpose | Body/query summary | Response summary | Status | Suggested Postman test | Variable to save |
|---|---|---|---|---|---|---|---|---|
| POST | `/api/uploads/image` | Public currently | Upload image to Cloudinary. | Multipart form-data field `image`; JPG, JPEG, PNG, or WEBP; max 5 MB. | Uploaded image `url` and `publicId`. | partial | Upload a valid image and verify whether admin auth should be required. | - |

