# AGENTS.md

## Project Name

ShopPilot CMS

## Project Goal

ShopPilot CMS is a reusable white-label ecommerce CMS platform with three main layers:

- Backend API
- Admin CMS dashboard
- Customer storefront

The goal is to build a client-ready ecommerce system that can be reused for Fiverr, Upwork, and direct client projects by changing branding, products, settings, content, and configuration.

## Main Rules

- Work one scoped task at a time.
- Read `API_MATRIX.md` before API work.
- Do not recreate existing modules.
- Do not touch unrelated files.
- Do not start the next module automatically.
- Update `API_MATRIX.md` when endpoints change.
- Update Postman files when API tests change.
- Run affected lint/typecheck checks, not a full build every time.
- Ask before adding dependencies.
- Do not commit automatically.
- Summarize files changed and checks to run.

## Engineering Boundaries

- Do not modify application code unless the user explicitly approves a scoped coding task.
- Keep backend, admin, storefront, docs, and Postman work separated by task scope.
- Prefer existing project patterns over introducing new structure.
- Avoid broad refactors during module work.
- Keep client-specific values in environment variables, settings, or documented configuration.

## Workflow Discipline

Use this default flow for implementation tasks:

Plan -> Build -> Update API Matrix -> Update Postman -> Test -> Review -> Commit

Stop after the requested scope is complete and report the result. Wait for the user before moving to another module.
