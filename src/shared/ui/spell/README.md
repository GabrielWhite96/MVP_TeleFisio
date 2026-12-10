# Spell UI (mobile physio)

Installed via shadcn `@spell/*` registry. Prefer these for new mobile physio chrome and screens.
Map colors to Fisionotes tokens (`--color-primary`, `--color-ink`); do not keep purple defaults.

## Registry note

`@spell/button` and `@spell/loader` are not published. Closest equivalents installed:

| Need | Installed registry | Import |
|------|--------------------|--------|
| Button | `@spell/rich-button` | `@/shared/ui/spell/rich-button` → `RichButton` |
| Loader | `@spell/spinner` | `@/shared/ui/spell/spinner` → `Spinner` |

Alternatives available later: `@spell/flow-button`, `@spell/pop-button`, `@spell/bars-spinner`.

## Brand mapping

- `RichButton` defaults to `color="teal"`, remapped to `--color-primary` / `--color-ink`.
- Prefer `color="teal"` or `color="default"` (ink). Do **not** use `purple`, `violet`, or `fuchsia` in mobile physio.
- `Spinner` defaults to `text-[var(--spell-loader-color)]` → `--color-primary` under `.mobile-physio-shell`.
- Shell CSS vars: `--spell-accent`, `--spell-accent-ink`, `--spell-loader-color` in `mobile-tokens.css`.

## Installed components

- `rich-button.tsx` — Spell Rich Button
- `spinner.tsx` — Spell Spinner (loader)
