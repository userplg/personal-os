# Home

The app's start screen (`/`): a greeting, today's date, and one card per module
showing where it stands today. Settings opens from the gear button.

## How it works

Home owns no data. Each module exports a `use…Today` hook from `today.ts`, its second public entry (`@/features/<name>/today`, allowed by the lint boundary rule). It is kept out of the module's index because the router imports every index, and the hook would pull the module's data code into the app shell
that returns a `TodaySummary` (`src/core/lib/today.ts`): a headline, an optional
detail line, optional label/value lines, where the card links and its call to
action. The module owns the logic and wording (in its `today.ts`, with a pure
`summarise…Today` function that is unit-tested); Home only lays the cards out.

| Card  | Shows                                                                      | Opens                            |
| ----- | -------------------------------------------------------------------------- | -------------------------------- |
| Gym   | Workout in progress (live), today's workout, or the last one               | The log, the workout, or Gym     |
| Food  | Today's lunch and dinner, items left on this week's shopping list          | Food                             |
| Dance | Today's practice, or the next move to practise; week sessions, moves clean | New practice                     |
| Learn | Today's lesson (or that it's done), streak, reviews due                    | The lesson, the review, or Learn |

## Adding a module

Give the module a `today.ts` with `summarise…Today` + `use…Today`
and add a `TodayCard` to `screens/HomeScreen.tsx`.
