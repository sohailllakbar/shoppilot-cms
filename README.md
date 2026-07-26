# ShopPilot CMS

Multi-tenant e-commerce platform: a single deployment provisions each client an isolated CMS and storefront, with fully separated data and revenue.

ShopPilot CMS is a full-stack platform for product-based stores that need a customer-facing storefront, an admin CMS, and an operational dashboard. Fashion is the primary reference vertical today, but the platform isn't locked to it — a client can start with clothing and expand into shoes, bags, or accessories without a structural rebuild. Each client store is created through the platform's own store-provisioning flow rather than a separate deployment per client.

## Tech Stack

- Next.js
- TypeScript
- Tailwind CSS
- Node.js
- Express.js
- MongoDB
- Cloudinary
- JWT Auth
- RBAC

## Repository Structure

```txt
shoppilot-cms/
  apps/
    storefront/          # Next.js customer-facing e-commerce website
    admin/               # Next.js admin CMS and dashboard
    api/                 # Node.js + Express.js API service
  packages/
    config/              # Shared TypeScript, linting, Tailwind, and app config
    shared/              # Shared types, constants, utilities, and validation schemas
    ui/                  # Reusable white-label UI components
  docs/
    architecture/        # System design notes and technical decisions
    deployment/          # Hosting, domain, database, and Cloudinary setup notes
    client-handoff/      # Reusable client delivery checklist and handoff docs
  scripts/               # Local setup, seed, migration, and delivery helper scripts
  AGENTS.md              # Agent and contributor operating instructions
  .env.example           # Environment variable template
  README.md              # Project overview
```

## Planned Applications

### Storefront

The public clothing e-commerce website. It will eventually include catalog browsing, product details, cart, checkout flow, customer account pages, and brand-specific content.

### Admin CMS

The private admin interface for store owners and staff. It will eventually manage products, categories, collections, orders, customers, promotions, media, settings, and role-based access.

### API

The backend service for authentication, RBAC, product data, orders, settings, media uploads, and integrations.

## White-Label Goals

- Rebrand quickly with client name, logo, colors, copy, and domain.
- Isolate client-specific configuration in environment variables and settings.
- Keep shared business logic reusable across multiple clothing store projects.
- Support a delivery workflow suitable for Fiverr and Upwork projects.

## Current Status

Initial professional monorepo foundation only.

No application features, routes, database models, authentication logic, or UI components have been implemented yet.

## Workspace Setup

This repository uses pnpm workspaces with Turborepo for task orchestration.

### Requirements

- Node.js 20 or newer
- pnpm 9 or newer

### Install

```bash
corepack enable
pnpm install
```

### Common Commands

```bash
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm format
pnpm format:check
```

The app directories are reserved for their planned runtimes:

- `apps/storefront`: Next.js storefront
- `apps/admin`: Next.js admin CMS and dashboard
- `apps/api`: Express.js TypeScript API

The package directories are reserved for shared workspace code and configuration:

- `packages/shared`: shared types, utilities, constants, and schemas
- `packages/ui`: reusable white-label UI components
- `packages/config`: shared TypeScript and tooling configuration

## Next Milestones

1. Initialize Next.js apps for storefront and admin.
2. Initialize Express.js API with TypeScript.
3. Add package-level TypeScript configs and workspace package manifests.
4. Add shared package aliases after the apps and packages are initialized.
5. Add database, Cloudinary, JWT auth, and RBAC foundations when explicitly requested.
6. Build storefront, CMS, and dashboard features incrementally.
