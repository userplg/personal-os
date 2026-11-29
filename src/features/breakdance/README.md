# Breakdance module

A skill tree of moves you rate from 0 to 5, a practice log, and video clips you can compare side by side. Mounted at `/dance`.

Diagrams: [developer guide §12](../../../docs/developer-guide.md#12-the-breakdance-module) · [user flows §8](../../../docs/user-flows.md#8-breakdance).

```mermaid
flowchart LR
    tree["Skill tree<br/>5 branches, 34 starter moves"] --> level["Level 0–5 per move<br/>3 = Clean unlocks what's next"]
    practice["Practice log<br/>date, minutes, moves"] --> level
    level --> next["Practise next<br/>on the home screen"]
    videos["Videos per move<br/>attempts + references"] --> compare["Compare two clips<br/>in step, slowed down"]
```

## Files

| Path                                | What it does                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `index.tsx`                         | **Public API.** Exports `breakdanceRoutes`                                     |
| `screens/DanceLayout.tsx`           | Wraps every screen; adds missing starter moves                                 |
| `screens/DanceHomeScreen.tsx`       | Moves clean, this week's practice, Practise next, branches, recent practice    |
| `screens/BranchScreen.tsx`          | One branch as a tree: moves after their prerequisites, locked ones greyed out  |
| `screens/MoveDetailScreen.tsx`      | Level picker, practice stats, videos, what it needs and unlocks, level history |
| `screens/MoveFormScreen.tsx`        | Add or edit a move: name, branch, the moves that come first, notes             |
| `screens/PracticeFormScreen.tsx`    | Log or edit a session; add moves and raise their levels                        |
| `screens/PracticeHistoryScreen.tsx` | Every session, newest first                                                    |
| `screens/VideoScreen.tsx`           | Play a clip with slow motion; change its type, add notes, delete, compare      |
| `screens/CompareScreen.tsx`         | Two clips stacked and played together, each with its own start point           |
| `components/TreeNodeRow.tsx`        | One move in the tree: node on the rail, indent by depth, status                |
| `components/LevelPicker.tsx`        | 0–5 buttons (radio group), full or compact                                     |
| `components/LevelMeter.tsx`         | Five small bars showing a level                                                |
| `components/VideoThumb.tsx`         | A clip's thumbnail tile                                                        |
| `components/PracticeRow.tsx`        | A session as a list row                                                        |
| `components/styles.ts`              | Shared styled pieces: section heading, progress bar, video grid                |
| `data/seedMoves.ts`                 | The starter tree                                                               |
| `data/moves.ts`                     | Seed, list and load moves; set levels; create, edit and remove moves           |
| `data/practice.ts`                  | Save, list, load and delete practice sessions                                  |
| `data/videos.ts`                    | Store, update and delete clips; load stored files; pick a pair to compare      |
| `data/hooks.ts`                     | Live-query hooks                                                               |
| `domain/tree.ts`                    | Unlocking, tree layout, progress, Practise next, loop detection                |
| `domain/format.ts`                  | Minutes, clip lengths, file sizes, weekly totals                               |
| `media/videoInfo.ts`                | Reads a clip's length and makes a thumbnail in the browser                     |
| `hooks/useBlobSource.ts`            | Points a `<video>` or `<img>` at a stored file and frees it afterwards         |
| `labels.ts`                         | Branch, level, video type and speed labels                                     |

## Key behaviours

- **Levels:** 0 Not started, 1 Learning, 2 Getting there, 3 Clean, 4 Confident, 5 Battle-ready.
- **A move unlocks once every prerequisite is Clean (3+).** Prerequisites can be in other branches. Locked moves can still be opened and practised.
- **The starter tree is editable:** rename moves, change what comes first, add your own, remove any. Removed starter moves never come back.
- **Practise next** shows unlocked moves below Clean, started ones first.
- **Logging practice** records date, minutes and moves, and can raise levels in the same step.
- **Every level change is kept** (progress history) and sent to the activity log (`move_level_changed`, `practice_logged`).
- **Videos stay on this phone.** They are not in the JSON export, and are limited to 300 MB each. Deleting a clip frees its space straight away.
- **Compare** lines up the same moment in two clips with a start point each, then plays both at ¼×, ½× or 1×.

## Tests

- `domain/domain.test.ts`: unlocking, tree order and depth, progress, Practise next, loop detection, formatting.
- `data/data.test.ts`: the v3 → v4 upgrade, starter tree integrity and seeding, levels and history, custom moves and validation, practice sessions, video storage and deletion, comparison pairs.
