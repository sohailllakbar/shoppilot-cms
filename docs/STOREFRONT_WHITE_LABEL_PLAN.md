# Storefront White-Label Plan

## Goal

ShopPilot CMS should power ecommerce storefronts for many business types without rebuilding the app. A client should be able to sell clothing, shoes, accessories, cosmetics, electronics, or mixed categories by changing CMS data, settings, products, banners, pages, and categories.

## Current Storefront Audit

The storefront already supports the main white-label building blocks:

- Store settings for brand name, logo, currency, contact, delivery, and payment display.
- Banners for homepage hero content and links.
- Categories for collections.
- Products for catalog, product detail, related products, pricing, stock, images, tags, size, and color.
- CMS pages for content such as About, Privacy, Terms, and Policies.
- FAQs, newsletter, contact, reviews, cart, checkout, wishlist, and account flows.

The storefront has now been adjusted so customer-facing copy avoids hardcoded niche wording such as clothing, shoes, fashion, or fixed ShopPilot branding. Fallback copy is generic and visible content should come from CMS data wherever possible.

## Homepage Section Map

Current homepage sections:

| Section | Data source | Current behavior | White-label status |
|---|---|---|---|
| Header | Settings | Uses store name, logo, tagline, product/cart/account links | Ready |
| Hero | Banners + Settings + Products fallback image | Uses active homepage hero banner; falls back to settings copy | Ready |
| Trust Bar | Settings | Delivery, payment, support content from settings | Ready |
| Category Grid | Categories | Shows active categories as storefront collections | Ready |
| Featured Products | Products | Shows featured products, falling back to active products | Ready |
| Newsletter | Settings + Newsletter API | Uses store tagline/name and tested subscribe endpoint | Ready |
| Footer | Settings | Store description, contact, address, copyright | Ready |

## Recommended Future Section Controls

For a fully configurable CMS builder, homepage section control should become a dedicated CMS module rather than being stored only inside Settings.

Recommended new module:

**Storefront Sections / Page Builder**

Suggested section fields:

- `pageKey`: `home`, `category`, `product`, or custom page key
- `type`: `hero`, `category_grid`, `product_grid`, `banner`, `content`, `faq`, `reviews`, `newsletter`, `custom_html`
- `title`
- `subtitle`
- `description`
- `dataSource`: `manual`, `featured_products`, `latest_products`, `sale_products`, `categories`, `faqs`, `reviews`
- `linkedBanner`
- `linkedCategory`
- `linkedProducts`
- `sortOrder`
- `isActive`
- `layout`: `grid`, `carousel`, `split`, `full_bleed`, `compact`
- `settings`: object for per-section display options

Why a new module is better than Settings:

- Settings should remain global store configuration.
- Section ordering and layout is page content, not store configuration.
- A dedicated module allows multiple pages, reusable sections, scheduling, sort order, and active/inactive control.
- It avoids making the Settings model too large and difficult to manage.

## Product Detail White-Label Rule

The product detail page should not assume clothing-only products. Current product fields still include `sizes` and `colors`, which can work for clothing and shoes, but future product flexibility should add generic attributes.

Recommended future product upgrade:

- Add `attributes`: array of `{ name, value }`
- Add `variants`: array of product variant objects if inventory must vary by size/color/material
- Keep `sizes` and `colors` for simple stores, but display them only when present

Examples:

- Clothing: size, color, material
- Shoes: size, color, sole type
- Electronics: brand, model, warranty, storage
- Cosmetics: shade, volume, skin type
- Mixed store: any custom attribute

## Next Professional Step

Do not rebuild the storefront. Continue with the current codebase and add a dedicated Storefront Sections module when the basic customer flow is manually tested and stable.
