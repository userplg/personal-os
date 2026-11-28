# ui/ — design system

Theme and reusable components. **Dark theme only**, built with styled-components. Nothing here knows about features or the database.

## Theme

All design tokens live in [`theme.ts`](theme.ts): `colors`, `gradients`, `font`, `space`, `radii`, `shadows`, `layout` (including safe areas and the tab bar size) and `motion`. Change a token there and the whole app follows. Never hard-code colours in components.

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
| `Screen`                                   | Every screen: large or compact title, back button, nav-bar actions, safe-area padding     |
| `NavButton`                                | Buttons in the nav bar (`bold` = filled pill, e.g. Finish, Save)                          |
| `ListSection` + `ListRow`                  | Grouped rows like iOS Settings; rows can link (`to`), act (`onClick`) or hold a `control` |
| `IconBadge`                                | Coloured icon square at the start of a row                                                |
| `Button`                                   | `primary`, `gym`, `tinted`, `plain`, `danger`; sizes `md` and `lg`                        |
| `SegmentedControl`                         | Picking one of 2–4 options (accessible radio group)                                       |
| `StatGrid`                                 | Headline numbers in tiles (`highlight` for gold)                                          |
| `TextFieldRow`, `SelectRow`, `SearchField` | Form inputs                                                                               |
| `EmptyState`                               | "Nothing here yet" screens                                                                |
| `TabBar`                                   | The floating tab bar (used by `app/TabLayout.tsx`)                                        |
| `GlobalStyle`                              | Page-wide reset and base styles (used once, in `App.tsx`)                                 |
| icons (`icons.tsx`)                        | Hand-drawn SVG icons. Add new ones here and export them from `index.ts`                   |

## Rules

- Styling-only props start with `$` (`$active`, `$tone`) so they don't reach the HTML.
- Exported styled components go in `.ts` files (like `IconBadge.ts`) so Fast Refresh keeps working.
- Inputs at least 16px (otherwise iOS zooms in). Use `bottomInset` so content isn't hidden behind the tab bar.
- Tests: render with `renderWithTheme()` from `src/test/render.tsx`.
