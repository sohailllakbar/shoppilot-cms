# ShopPilot CMS Client Walkthrough

## Purpose

Use this walkthrough to present ShopPilot CMS as a client-ready fashion ecommerce system for clothing, shoes, accessories, kids fashion, boutique brands, eastern/western wear, and mixed fashion stores.

The demo should feel calm, confident, and business-focused. Show the client that they can manage products, collections, homepage content, navigation, customers, and orders without needing a developer for everyday store updates.

## Before the meeting

Make a fresh demo shop with the client's own name on it. The [README](../README.md#a-demo-shop-to-show) explains the command:

```powershell
pnpm --filter @shoppilot/api run demo-shop --name "Name of the client"
```

Open the shop on your phone too. Show the client that first: most of their customers will come on a phone.

## 5-Minute Demo Flow

1. Open the storefront home page.
   - Say: "This is the customer-facing fashion store. Branding, navigation, collections, products, and homepage sections can be controlled from the CMS."
   - Show the logo, navigation, hero/home sections, product rows, and newsletter area.

2. Open Men, Women, and Kids collections.
   - Say: "Collections are made for real fashion stores. A client can create sections like Men, Women, Kids, Shoes, Sale, New Arrivals, or any boutique collection."
   - Show that each collection has its own products.

3. Open a product detail page.
   - Say: "Each product has images, price, sale price, stock, SKU, sizes, colors, description, tags, and related products."
   - Show wishlist and add-to-cart.

4. Open cart and checkout.
   - Say: "The customer can save products, manage cart quantity, and place an order through checkout."
   - Show order summary, delivery details, payment method, and order success.

5. Open the admin CMS.
   - Say: "Behind the storefront is the admin dashboard where the store owner manages catalog, content, customers, and orders."
   - Quickly show Products, Collections/Navigation, Orders, and Website Builder.

## 10-Minute Demo Flow

1. Storefront overview.
   - Show Home.
   - Highlight CMS-controlled logo, navigation, collections, product rows, and polished fashion copy.
   - Mention the storefront is mobile-first and suitable for fashion brands.

2. Customer shopping flow.
   - Open `/products`.
   - Search or filter products.
   - Open a product detail page.
   - Add product to wishlist.
   - Add product to basket.
   - Show cart count and wishlist count updating.

3. Checkout flow.
   - Open cart.
   - Update quantity.
   - Continue to checkout.
   - Fill delivery details.
   - Place order.
   - Show order success page with order details.

4. Content pages and forms.
   - Show About Us page.
   - Show FAQs.
   - Show Contact.
   - Show Reviews.
   - Say: "The store can support trust content, customer support, reviews, and lead capture."

5. Admin CMS control.
   - Show Dashboard.
   - Show Products.
   - Show Categories/Collections.
   - Show Navigation.
   - Show Website Builder/Home.
   - Show Orders and Customers.
   - Say: "The client does not need to touch code for normal catalog and content updates."

6. Close with business value.
   - Say: "This gives you a ready fashion ecommerce foundation with storefront, CMS, and backend API. For each client, we change branding, products, collections, content, and settings."

## Storefront Script

Start on Home:

"This is the customer storefront. It is built for fashion ecommerce, so it supports clothing, shoes, accessories, kids fashion, boutiques, and mixed fashion stores. The navigation, collections, home sections, product data, and brand content are all designed to be managed from the CMS."

Open Collections:

"Here we have client-friendly collections like Men, Women, Kids, and Sale. If a client wants Western, Eastern, Shoes, Bags, New Arrivals, or Eid Collection, we create that collection and connect products to it."

Open Product Detail:

"This product page includes fashion-specific details: images, price, sale price, stock, SKU, sizes, colors, product description, tags, wishlist, add to basket, and related products."

Open Cart and Checkout:

"The customer can add items to the cart, update quantity, continue shopping, and complete checkout. The order then appears in the admin side for store management."

## Admin CMS Script

Open Admin Dashboard:

"This is the control center for the store owner. The admin can manage products, categories, customers, orders, inventory, payments, invoices, returns, content, reviews, newsletters, contact messages, shipping, tax, uploads, notifications, and analytics."

Open Products:

"Products can be created and edited here. This is where the client manages names, images, prices, stock, descriptions, and product details."

Open Collections:

"Collections make the store flexible. Instead of hardcoding pages like Kids or Women, the client creates a collection and links products or categories to it."

Open Navigation:

"The navigation builder lets the client decide what appears in the menu. A nav item can open a collection, page, product, category, or custom link."

Open Website Builder/Home:

"The website builder organizes the storefront by page. For the Home page, the client can control sections like hero, collections, product rows, sale banners, content, newsletter, and footer-related content."

Open Orders:

"When customers place orders, the admin can review and manage them here."

## Client Benefit Talking Points

- Built for fashion stores, not generic business websites.
- Reusable for multiple client projects by changing branding, products, collections, and content.
- Includes backend API, admin dashboard, and customer storefront.
- Store owners can manage daily content and catalog updates without code.
- Supports real ecommerce flow: product browsing, wishlist, cart, checkout, and orders.
- Collections make the site flexible for Men, Women, Kids, Shoes, Sale, New Arrivals, and custom fashion edits.
- CMS-driven navigation makes client menu changes easy.
- Good fit for Fiverr, Upwork, boutique brands, and local clothing stores.

## Fiverr/Upwork Pitch Positioning

Short pitch:

"I can build you a professional fashion ecommerce website with a complete admin CMS. You will be able to manage products, collections, homepage sections, navigation, orders, customers, reviews, FAQs, contact messages, newsletter, shipping, and settings from your dashboard."

Expanded pitch:

"This is not just a static website. It is a complete fashion ecommerce CMS with backend API, admin dashboard, and customer storefront. It is suitable for clothing brands, shoes stores, accessories stores, kids fashion, boutiques, and mixed fashion stores. I can customize the branding, homepage, collections, products, content, and settings for your business."

## Features To Show

- Storefront home page.
- CMS-controlled navigation and logo.
- Men, Women, Kids, Sale, and product collections.
- Product listing and filters.
- Product detail with wishlist and add-to-cart.
- Cart and checkout.
- Order success.
- Customer account.
- Admin Products.
- Admin Collections.
- Admin Navigation.
- Website Builder/Home.
- Admin Orders and Customers.
- FAQs, Reviews, Contact, Newsletter.

## Features To Avoid Showing

- Raw API routes or developer tooling.
- Postman collection unless the client is technical.
- Internal status files.
- Any seed/admin testing accounts.
- Unfinished builder subsections that are still marked Pending.
- Code editor or terminal unless the client specifically asks for technical proof.
- Health page.

## Final Readiness Checklist

- Storefront opens on Home without errors.
- Logo and navigation look client-ready.
- Men, Women, and Kids collections have products.
- Product cards have real images, prices, and descriptions.
- Product detail add-to-cart works.
- Wishlist count updates.
- Basket count updates.
- Cart quantity controls work.
- Checkout creates an order.
- Order success shows confirmation details.
- Contact form submits.
- Newsletter form submits.
- Reviews page loads and allows submission.
- Admin dashboard opens.
- Products, Collections, Navigation, Website Builder, Orders, and Customers can be shown confidently.
- Do not start a new feature during the walkthrough.

## Recommended Demo Path

1. Storefront Home
2. Collections -> Women
3. Collections -> Men
4. Collections -> Kids
5. Products
6. Product Detail
7. Wishlist
8. Cart
9. Checkout
10. Order Success
11. Admin Dashboard
12. Products
13. Collections
14. Navigation
15. Website Builder/Home
16. Orders

## Current Recommendation

The project is ready for a client walkthrough. The next work should be a rehearsal pass: open each screen in order, speak through this script, and fix only issues found during that walkthrough.
