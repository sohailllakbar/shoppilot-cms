# AGENTS.md

## Project Intent

ShopPilot CMS is a reusable white-label clothing e-commerce CMS platform. The goal is to support rapid client delivery by keeping the storefront, admin CMS, dashboard, backend API, and shared packages organized from the beginning.

## Current Boundary

This repository currently contains structure and documentation only.

Do not add features, routes, database models, authentication flows, UI screens, or business logic unless explicitly requested.

## Expected Architecture

- `apps/storefront`: Next.js customer storefront.
- `apps/admin`: Next.js admin CMS and dashboard.
- `apps/api`: Node.js and Express.js backend API.
- `packages/shared`: Shared TypeScript types, constants, utilities, and validation schemas.
- `packages/ui`: Reusable UI components for white-label delivery.
- `packages/config`: Shared project configuration.
- `docs`: Architecture, deployment, and client handoff documentation.
- `scripts`: Local setup and delivery automation scripts.

## Engineering Rules

- Use TypeScript across application and package code.
- Keep client-specific values in environment variables or documented settings.
- Prefer reusable, white-label abstractions only when they reduce real duplication.
- Keep storefront, admin, and API concerns separate.
- Use RBAC terminology consistently: `super_admin`, `admin`, `manager`, `staff`, and `customer`.
- Avoid introducing dependencies before the apps are initialized.
- Do not commit real secrets, credentials, tokens, API keys, database URLs, or client private data.

## Delivery Mindset

This platform should remain easy to clone, brand, configure, deploy, and hand off.

When adding future features, document any client-specific setup steps in `docs/client-handoff` or `docs/deployment`.

## Naming Conventions

- Use clear domain names: `product`, `category`, `collection`, `variant`, `order`, `customer`, `media`, `role`, and `permission`.
- Prefer folder names that describe product areas instead of technical implementation details.
- Keep file and folder names lowercase with hyphens where practical.

## Environment Variables

Use `.env.example` as the source template for required configuration.

Local `.env` files should remain untracked.
