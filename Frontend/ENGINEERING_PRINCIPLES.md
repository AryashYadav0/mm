# Engineering Principles

This project follows these implementation rules to keep the frontend maintainable and scalable as features grow.

## 1) Centralize Domain Rules

- Keep app flow constants (`roles`, `pages`, `app states`, home-page mapping) in one place.
- Avoid repeated string literals for route/page ids across components.
- Use shared role/theme/navigation configuration instead of repeated inline conditionals.

## 2) Keep Components Focused

- UI components should primarily render.
- Shared business logic (scoring, answer validation, utility checks) belongs in `src/utils`.
- Prefer small helpers over duplicated logic blocks in multiple render paths.

## 3) Deterministic UI and Logic

- Avoid random outcomes for core product behavior (for example, exam scoring).
- Use deterministic formulas so behavior is testable and predictable.
- Avoid unstable render-time randomness in visual structures unless explicitly needed.

## 4) Reliable Side Effects

- All intervals/timeouts must be cleaned up in effect cleanup.
- Avoid recreating timers unnecessarily every state tick.
- Side effects should be explicit and isolated.

## 5) Stable Identity in Lists

- Never use array index as key when a stable identity exists.
- Use domain identifiers (`id`, `name`, `cycle`, `date`) to prevent UI reconciliation bugs.

## 6) Dependency Compatibility

- Keep framework and plugin versions on supported ranges.
- Resolve peer dependency mismatches instead of relying on override warnings.
- Verify production build after every dependency update.

## 7) Build Gate

Before merge:

1. `npm install`
2. `npm run build`
3. Confirm no dependency mismatch warnings for core tooling
