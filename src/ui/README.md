# ui/ — design system

Theme and reusable components, built with styled-components, in a **light** ("cozy": cream and sage) and a **dark** theme. Nothing here knows about features or the database.

## Theme

All design tokens live in [`theme.ts`](theme.ts): `colors`, `gradients`, `font` (`display` is the monospace for titles, labels and numbers), `space`, `radii`, `shadows`, `art` (pixel-art colours), `layout` (safe areas, tab bar, sidebar and the 900 px wide breakpoint) and `motion`. `lightTheme` and `darkTheme` have the same shape; the app picks one from the per-device Appearance choice (`core/lib/appearance.ts`). Change a token there and the whole app follows. Never hard-code colours in components: anything you add must exist in both themes.

```ts
const Card = styled.div`
  ${({ theme }) => css`
    background: ${theme.colors.surface};
    border-radius: ${theme.radii.lg};
  `}
`;
```

## Components

| Component                                  | Use it for                                                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `Screen`                                   | Every screen: large title that scrolls away, or a pinned compact bar with back button     |
| `NavButton`                                | Buttons in the nav bar (`bold` = filled pill, e.g. Finish, Save)                          |
| `ListSection` + `ListRow`                  | Grouped rows like iOS Settings; rows can link (`to`), act (`onClick`) or hold a `control` |
| `IconBadge`                                | Coloured icon square at the start of a row                                                |
| `Button`                                   | `primary`, `gym`, `tinted`, `plain`, `danger`; sizes `md` and `lg`                        |
| `SegmentedControl`                         | Picking one of 2–4 options (accessible radio group)                                       |
| `StatGrid`                                 | Headline numbers in tiles (`highlight` for gold)                                          |
| `TextFieldRow`, `SelectRow`, `SearchField` | Form inputs                                                                               |
| `EmptyState`                               | "Nothing here yet" screens                                                                |
| `TabBar`                                   | The floating tab bar on phones (hidden from the wide breakpoint)                          |
| `Sidebar`                                  | Navigation on wide screens (hidden below the breakpoint)                                  |
| `Scene`, `Mascot`, `Pine` (`art/`)         | Original pixel art, recoloured by the theme; `Scene` is the landscape banner              |
| `GlobalStyle`                              | Page-wide reset and base styles (used once, in `App.tsx`)                                 |
| icons (`icons.tsx`)                        | Hand-drawn SVG icons. Add new ones here and export them from `index.ts`                   |

## Rules

- Styling-only props start with `$` (`$active`, `$tone`) so they don't reach the HTML.
- Exported styled components go in `.ts` files (like `IconBadge.ts`) so Fast Refresh keeps working.
- Inputs at least 16px (otherwise iOS zooms in). Use `bottomInset` so content isn't hidden behind the tab bar; fixed elements also offset by `var(--sidebar-width)`.
- Pixel art: sprites are character grids in `art/sprites.ts`; each character maps to a `theme.art` colour. `sprites.test.ts` checks every sprite is rectangular and uses known colours.
- Tests: render with `renderWithTheme()` from `src/test/render.tsx`.
