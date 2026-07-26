# Project Control

## Project Vision

ShopPilot is a multi-tenant ecommerce platform: one deployment provisions an isolated CMS and storefront for each client store, with the client's own revenue and operations data fully separated from every other store on the platform. It supports a backend API, admin CMS dashboard, and customer storefront that can be adapted for any product-based store — starting with fashion, but not limited to it — through branding, products, categories, collections, promotions, content, settings, and deployment configuration.

The project should stay professional, modular, and easy to hand off. It is not locked to one vertical; a client should be able to start with clothing and pivot into shoes, bags, or accessories later without hitting a structural wall. Fashion remains the primary reference vertical for polished, reusable sections, but the platform itself is vertical-agnostic.

## Refined Product Direction

ShopPilot should be built as a vertical-agnostic ecommerce platform with fashion as its most polished reference vertical, not a CMS hardcoded to one product category.

Primary supported store types today:

- Clothing brands
- Shoes stores
- Bags and accessories stores
- Kids fashion stores
- Boutique brands
- Eastern/western wear stores
- Multi-category fashion stores

More verticals are added as client demand and store-builder flexibility grow.

Core storefront sections:

- Announcement bar
- Navbar with dropdowns
- Hero banner
- Shop by collection
- Featured categories
- New arrivals
- Trending or best sellers
- Sale or clearance banner
- Brand story or content block
- Reviews
- FAQs
- Newsletter
- Footer

## Backend API Layer

The backend API owns data, authentication, authorization, business rules, integrations, and operational workflows.

API work should be tracked through `API_MATRIX.md`. When endpoints change, the matrix must be updated in the same task. When API test behavior changes, the Postman files must also be updated.

## Admin CMS Layer

The admin CMS dashboard is the operational control center for store owners and staff. It should manage catalog, orders, customers, inventory, payments, content, settings, reports, and fashion storefront presentation.

Admin work should consume existing API contracts instead of inventing duplicate data shapes. The Page Builder UX should be page-based and non-technical: Website Builder -> Pages -> Home -> Navbar, Hero, Collections, Product Rows, Sale Banner, Footer.

## Storefront Layer

The storefront is the customer-facing ecommerce experience. It should present fashion brand content, collections, products, cart, checkout, customer account features, and order flows using the reusable backend.

Storefront work should remain configurable and white-label friendly inside the fashion ecommerce niche.

## Current Workflow

Plan -> Build -> Update API Matrix -> Update Postman -> Test -> Review -> Commit

Each module should move through that workflow before starting another module.

## Tool Usage

- ChatGPT Browser: mentor/architecture
- Codex Desktop: planning, docs, review, Postman, worktrees
- VS Code Codex: real code changes
- Postman: API testing
- Git: checkpoints

## Next Current Priority

Complete the Product Detail Page Builder refinement track before returning to final client demo prep.

Current order:

1. Product Trust, Delivery & Support Blocks v2
2. Product Information Sections v2
3. Focused Product Detail Page desktop/tablet/mobile QA
4. Retest expanded Settings and Product Attributes / Options APIs in Postman
5. Return to client demo recording and delivery package

Do not start unrelated storefront modules until the product detail builder track is stable.
