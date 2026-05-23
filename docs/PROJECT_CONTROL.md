# Project Control

## Project Vision

ShopPilot CMS is a reusable white-label ecommerce CMS platform for client delivery. It should support a backend API, admin CMS dashboard, and customer storefront that can be adapted for each client through branding, products, content, settings, and deployment configuration.

The project should stay professional, modular, and easy to hand off.

## Backend API Layer

The backend API owns data, authentication, authorization, business rules, integrations, and operational workflows.

API work should be tracked through `API_MATRIX.md`. When endpoints change, the matrix must be updated in the same task. When API test behavior changes, the Postman files must also be updated.

## Admin CMS Layer

The admin CMS dashboard is the operational control center for store owners and staff. It should manage catalog, orders, customers, inventory, payments, content, settings, and reports.

Admin work should consume existing API contracts instead of inventing duplicate data shapes.

## Storefront Layer

The storefront is the customer-facing ecommerce experience. It should present brand content, products, cart, checkout, customer account features, and order flows using the reusable backend.

Storefront work should remain configurable and white-label friendly.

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

Use `API_MATRIX.md` to create Postman automation, then test P0 APIs.
