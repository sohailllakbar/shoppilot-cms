# Codex Threads for ShopPilot CMS

This file defines how to use Codex threads professionally for ShopPilot CMS. Each thread has a specific lane, file scope, and default command.

## Global Thread Rules

- Each thread must stay in its lane.
- If a task belongs to another thread, say which thread should handle it.
- Before modifying files, give a short plan.
- After modifying files, summarize changed files and the next verification command.
- Do not start a new module automatically.
- Git is the checkpoint system; do not commit automatically.
- Do not modify application code unless the active thread and task explicitly allow it.

## 01 - Project Control Room

### Purpose

- Roadmap
- Module status
- Next step decisions
- Project audit

### Allowed Files

- `MODULE_STATUS.md`
- `docs/PROJECT_CONTROL.md`
- `ROADMAP.md` if created later

### Not Allowed

- Application code

### Default Command

```text
Continue your role. Review current project status and tell me the next professional step. Do not modify code.
```

## 02 - API Matrix & Documentation

### Purpose

- `API_MATRIX.md`
- Endpoint documentation
- Request/response summaries

### Allowed Files

- `API_MATRIX.md`

### Not Allowed

- Application code unless explicitly approved

### Default Command

```text
Continue your role. Sync API_MATRIX.md with current routes/controllers/validations. Do not modify application code.
```

## 03 - Postman Automation

### Purpose

- Postman collection
- Postman environment
- Postman MCP
- Request body fixes
- Variable chaining

### Allowed Files

- `postman/`

### Not Allowed

- Application code unless explicitly approved

### Default Command

```text
Continue your role. Audit and improve Postman collection/environment based on API_MATRIX.md. Do not modify application code.
```

## VS Code Codex / Active Coding

### Purpose

- Real code changes
- Backend/API work
- Admin UI work
- Storefront work

### Allowed Files

- Application code
- `docs/API_MATRIX.md` or `API_MATRIX.md` when API changes
- `postman/` when API testing changes

### Rules

- Use `prompts/MODULE_TASK.md`.
- One scoped task at a time.
- Inspect first and give a plan before coding.
- Do not start next module automatically.
