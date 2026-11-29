# Learning module (Daily Java)

One short Java lesson a day with a 3-question quiz, spaced review of earlier questions, and a streak. Mounted at `/learn`.

Diagrams: [developer guide §13](../../../docs/developer-guide.md#13-the-learning-module) · [user flows §9](../../../docs/user-flows.md#9-daily-learning).

```mermaid
flowchart LR
    pack["Bundled lessons<br/>content/java (30 topics)"] --> lesson["Today's lesson<br/>read + 3 questions"]
    lesson --> review["Spaced review<br/>Leitner boxes 1–5"]
    lesson --> streak["Streak<br/>days with a finished lesson"]
    review --> review
```

## Files

| Path                          | What it does                                                                |
| ----------------------------- | --------------------------------------------------------------------------- |
| `index.tsx`                   | **Public API.** Exports `learningRoutes`                                    |
| `screens/LearnHomeScreen.tsx` | Streak, today's lesson, reviews due, lessons done, accuracy                 |
| `screens/LessonScreen.tsx`    | Read a lesson, take its quiz, see the score                                 |
| `screens/ReviewScreen.tsx`    | Up to 10 due questions from earlier lessons                                 |
| `screens/TopicsScreen.tsx`    | Every lesson in order, done or not; any can be opened                       |
| `components/QuizRunner.tsx`   | Steps through questions and saves each answer                               |
| `components/QuestionCard.tsx` | Prompt, code, shuffled options, right/wrong feedback and explanation        |
| `components/LessonBody.tsx`   | Renders the lesson Markdown subset                                          |
| `components/styles.ts`        | Code block, inline code, learning button                                    |
| `content/java/part1–3.ts`     | **The 30 lessons and their questions**                                      |
| `content/java/index.ts`       | The Java pack (order and version)                                           |
| `content/loadPack.ts`         | Loads the pack as its own code chunk                                        |
| `content/content.test.ts`     | Checks every lesson and question is well formed                             |
| `data/progress.ts`            | Record answers (and their review box), complete lessons, due reviews, stats |
| `data/hooks.ts`               | `usePack` and live-query hooks                                              |
| `domain/content.ts`           | Types for packs, topics and questions                                       |
| `domain/schedule.ts`          | Today's lesson, streaks, Leitner review scheduling                          |
| `domain/markdown.ts`          | The tiny Markdown parser for lessons                                        |
| `domain/quiz.ts`              | Seeded option shuffle, percentages                                          |
| `labels.ts`                   | Question type labels, review session size                                   |

## Key behaviours

- **Today's lesson** is the first one you haven't finished, in pack order; once you finish it, it stays as today's lesson until midnight.
- **Every answer is saved immediately**, so leaving mid-quiz keeps your progress, and it schedules the question for review: right moves it up a box (3, 7, 14, 30 days), wrong sends it back to tomorrow.
- **Options are shuffled** with a fixed seed per question, so the right answer isn't always in the same place, and a question always looks the same.
- **Streak:** consecutive days with at least one finished lesson. Today not done yet doesn't break it until the day ends.
- **Lessons are code, not data:** editing a lesson ships with the app and never touches your progress. Never change a topic or question id; bump the pack `version` instead.

## Writing or editing lessons

- Body: paragraphs, `- ` lists, ` ```java ` fences, `` `inline code` `` and `**bold**`. Nothing else is rendered.
- Each question: `mcq`, `predict_output` or `spot_bug`, 3–5 distinct options, the right `answer` index (any position: they're shuffled), and an explanation. `predict_output` and `spot_bug` need `code`.
- Run `npm test`: `content.test.ts` rejects broken ids, answers, options and code fences.

## Tests

- `domain/domain.test.ts`: today's lesson, streaks, review boxes, option shuffle, Markdown parsing.
- `data/data.test.ts`: the v4 → v5 upgrade, answers and review scheduling, due reviews, accuracy, lesson completion and activity.
- `content/content.test.ts`: the Java pack's integrity.
