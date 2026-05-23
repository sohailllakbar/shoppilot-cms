# Module Task Template

## Module Name

`<module-name>`

## Goal

`<short goal for this module>`

## Scope

- Backend:
- Admin:
- Storefront:
- Docs:
- Postman:

## Before Coding Checklist

- Confirm the requested module and exact scope.
- Read existing related files.
- Read `API_MATRIX.md` before API work.
- Check whether the module already exists.
- Identify affected routes, models, services, pages, docs, and Postman collections.
- Ask before adding dependencies.
- Confirm which checks should run for this scoped task.

## Implementation Checklist

- Follow existing project structure and naming.
- Do not recreate existing modules.
- Do not touch unrelated files.
- Keep backend, admin, storefront, docs, and Postman changes scoped.
- Keep reusable white-label behavior configurable.
- Preserve existing API response patterns.
- Preserve RBAC and auth conventions.

## After Coding Checklist

- Update `API_MATRIX.md` if endpoints changed.
- Update Postman files if API tests changed.
- Run affected lint/typecheck checks.
- Review changed files.
- Summarize files changed.
- Summarize checks run and checks still recommended.
- Do not commit automatically.
- Do not start the next module automatically.

## API_MATRIX Update Rule

If an endpoint is added, removed, renamed, or behavior changes, update `API_MATRIX.md` in the same task. Include route, method, auth/RBAC, purpose, request data, response data, and status.

## Postman Update Rule

If API behavior or test expectations change, update the relevant Postman collection/environment files in the same task. Keep Postman aligned with `API_MATRIX.md`.

## Review/Check Commands

Use affected checks instead of a full build every time.

```bash
pnpm --filter <workspace> lint
pnpm --filter <workspace> typecheck
pnpm --filter <workspace> test
```

Only run broader checks when the task affects shared configuration, workspace dependencies, or cross-app behavior.
