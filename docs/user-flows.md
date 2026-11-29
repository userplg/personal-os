# User Flows

> How a user moves through the app, and what the code does at each step. Pair this with the [Developer guide](developer-guide.md).
> Each flow names the screen and data function involved, so you can jump straight to the code.

## Contents

1. [Screen map](#1-screen-map)
2. [Logging a workout](#2-logging-a-workout)
3. [Ticking off a set](#3-ticking-off-a-set)
4. [Finishing or discarding](#4-finishing-or-discarding)
5. [Reviewing and editing past workouts](#5-reviewing-and-editing-past-workouts)
6. [Exercise library and custom exercises](#6-exercise-library-and-custom-exercises)
7. [Meal prep](#7-meal-prep)
8. [Breakdance](#8-breakdance)
9. [Daily learning](#9-daily-learning)
10. [Settings and data export](#10-settings-and-data-export)
11. [Install and updates](#11-install-and-updates)
12. [Lifecycles (state diagrams)](#12-lifecycles-state-diagrams)

---

## 1. Screen map

Every screen and how you get between them. The tab bar (Home, Gym, Food, Dance, Learn) is always visible. Settings opens from the gear button on Home.

```mermaid
flowchart TD
    subgraph tabs["Tab bar"]
        HomeTab(("Home"))
        GymTab(("Gym"))
        FoodTab(("Food"))
        DanceTab(("Dance"))
        LearnTab(("Learn"))
    end

    HomeTab --> Today["Home: today in every module<br/>/"]
    Today -- "gear button" --> Settings["Settings<br/>/settings"]
    Settings -- "back" --> Today
    Today -- "Gym card" --> Home
    Today -- "Gym card (workout running)" --> Log
    Today -- "Food card" --> Planner
    Today -- "Dance card" --> Practice
    Today -- "Learn card" --> Lesson
    Today -- "Learn card (lesson done, reviews due)" --> Review

    GymTab --> Home["Gym home<br/>/gym"]
    FoodTab --> Planner["Meal planner<br/>/food"]
    Planner -- "tap a meal cell" --> MealPick["Meal picker<br/>/food/plan"]
    MealPick -- "pick a recipe or type a meal" --> Planner
    MealPick -- "New recipe" --> RecipeNew["New recipe<br/>/food/recipes/new"]
    RecipeNew -- "Save" --> MealPick
    Planner -- "Shopping list card" --> Shop["Shopping list<br/>/food/shopping"]
    Planner -- "Recipe book" --> Book["Recipe book<br/>/food/recipes"]
    Book -- "row" --> Recipe["Recipe<br/>/food/recipes/:id"]
    Recipe -- "Edit" --> RecipeEdit["Edit recipe"]
    LearnTab --> LHome["Learn<br/>/learn"]
    LHome -- "Today's lesson" --> Lesson["Lesson + quiz<br/>/learn/topics/:id"]
    LHome -- "Review" --> Review["Review<br/>/learn/review"]
    LHome -- "All lessons" --> Topics["All lessons<br/>/learn/topics"]
    Topics -- "any lesson" --> Lesson
    Lesson -- "Review due questions" --> Review
    DanceTab --> DHome["Breakdance<br/>/dance"]
    DHome -- "a branch" --> Branch["Branch tree<br/>/dance/branches/:branch"]
    DHome -- "Practise next row" --> Move["Move<br/>/dance/moves/:id"]
    Branch -- "a move" --> Move
    Branch -- "+" --> MoveNew["New move"]
    Move -- "a clip" --> Clip["Video<br/>/dance/videos/:id"]
    Move -- "Compare" --> Compare["Compare<br/>/dance/compare"]
    Clip -- "Compare with" --> Compare
    DHome -- "Log practice" --> Practice["Log practice<br/>/dance/practice/new"]
    Move -- "Log practice" --> Practice

    Home -- "Start workout" --> Log["Log workout<br/>/gym/workouts/:id/log"]
    Home -- "Resume (live card)" --> Log
    Home -- "History row" --> Detail["Workout summary<br/>/gym/workouts/:id"]
    Home -- "Exercises" --> Library["Exercise library<br/>/gym/exercises"]

    Log -- "Add exercise" --> Picker["Add exercise<br/>…/:id/add-exercise"]
    Picker -- "tap an exercise" --> Log
    Picker -- "New" --> Form["New exercise<br/>/gym/exercises/new?addTo=:id"]
    Form -- "Save (adds it to the workout)" --> Log
    Log -- "exercise name" --> ExDetail["Exercise detail<br/>/gym/exercises/:exerciseId"]
    Log -- "Finish" --> Detail
    Log -- "Discard workout" --> Home

    Detail -- "Edit" --> Edit["Edit workout<br/>…/:id/edit"]
    Edit -- "Done" --> Detail
    Edit -- "Add exercise" --> Picker
    Detail -- "Exercise history" --> ExDetail
    Detail -- "Delete workout" --> Home

    Library -- "row" --> ExDetail
    Library -- "+" --> Form2["New exercise<br/>/gym/exercises/new"]
    Form2 -- "Save" --> ExDetail
    ExDetail -- "Edit (custom only)" --> Form3["Edit exercise<br/>…/:exerciseId/edit"]
    ExDetail -- "workout row" --> Detail
    ExDetail -- "Hide exercise" --> Library

    classDef main fill:#2a2a3a,stroke:#8b8bff,color:#fff
    class Today,Home,Log,Detail,Planner,Shop,DHome,Branch,Move,LHome,Lesson main
```

**Home** is where the app opens. Each card answers "where does this stand today?" and its button names the next step: _Resume_ a running workout (the card pulses), _Start_ one, _Plan_ today's meals, _Log_ a practice, _Start_ today's lesson or _Review_ due questions once it's done. Cards update live, so finishing a workout or a lesson changes Home immediately.

## 2. Logging a workout

The main journey. Everything is saved the moment it changes, so closing the app at any point loses nothing.

```mermaid
flowchart TD
    start([Open the app]) --> home["Gym home"]
    home --> active{Workout already<br/>in progress?}
    active -- yes --> resume["Tap the live card"] --> log
    active -- no --> tapStart["Tap Start workout"]
    tapStart --> sw["startWorkout()<br/>creates a workout named by time of day,<br/>or returns the active one"]
    sw --> log["Log workout screen<br/>clock running"]

    log --> addEx["Tap Add exercise"]
    addEx --> pick{Exercise exists?}
    pick -- yes --> choose["Search and tap it"]
    pick -- no --> create["Tap New, fill in name,<br/>muscle, equipment, tracking"]
    create --> createFn["createExercise()<br/>+ addExerciseToWorkout()"]
    choose --> addFn["addExerciseToWorkout()<br/>adds the exercise with 1 empty set"]
    createFn --> card
    addFn --> card["Exercise card appears<br/>'Previous' column shows last session"]

    card --> enter["Type weight and reps<br/>(or leave empty to reuse last time's)"]
    enter --> tick["Tap ✓ (see §3)"]
    tick --> more{More sets?}
    more -- yes --> addSet["Tap Add set<br/>addSet() copies the last set's values"] --> enter
    more -- no --> moreEx{More exercises?}
    moreEx -- yes --> addEx
    moreEx -- no --> finish(["Tap Finish (see §4)"])
```

**Small interactions on the log screen**

| Gesture                     | Result                                     | Code                                                            |
| --------------------------- | ------------------------------------------ | --------------------------------------------------------------- |
| Tap the workout name        | Rename it (saved when you leave the field) | `WorkoutEditor` → `renameWorkout`                               |
| Tap a set number            | Shows "Make warm-up / Delete set"          | `SetRow` → `updateSet`, `deleteSet`                             |
| Tap **⋯** on an exercise    | Move up, move down, remove                 | `ExerciseCard` → `moveWorkoutExercise`, `removeWorkoutExercise` |
| Tap the exercise name       | Opens its history and records              | link to `/gym/exercises/:id`                                    |
| Rest timer −15 / +15 / Skip | Adjusts or stops the countdown             | `useRestTimer`                                                  |

## 3. Ticking off a set

```mermaid
flowchart TD
    tap([Tap ✓ on a set]) --> done{Already ticked?}
    done -- yes --> untick["Untick: completedAt = null"] --> render
    done -- no --> fill["Fill empty fields from the<br/>same set last session"]
    fill --> valid{Has the values the<br/>tracking type needs?}
    valid -- "no (e.g. no reps, nothing last time)" --> shake["Row shakes, nothing saved"]
    valid -- yes --> save["Save values + completedAt = now"]
    save --> timer["Start 90 s rest timer"]
    save --> render["Live query re-renders:<br/>row turns green, card shows 2/3 sets"]
    timer --> countdown["Floating timer counts down"]
    countdown --> over["0:00 → 'Rest over'<br/>hides after 4 s"]
```

**Tracking types** decide what "has values" means: `weight_reps` needs weight and reps (weight 0 is allowed, e.g. an empty bar), `reps` needs reps, `time` needs seconds.

## 4. Finishing or discarding

```mermaid
flowchart TD
    fin([Tap Finish]) --> any{At least one set ticked?}
    any -- no --> alert["Alert: tick a set or discard"] --> back([Back to logging])
    any -- yes --> unfinished{Unticked sets?}
    unfinished -- yes --> warn["Confirm: 'N unticked sets will be discarded'"]
    unfinished -- no --> confirm["Confirm: 'Finish workout?'"]
    warn -- cancel --> back
    confirm -- cancel --> back
    warn -- OK --> run
    confirm -- OK --> run["finishWorkout()<br/>• remove unticked sets and empty exercises<br/>• set endedAt<br/>• log workout_completed<br/>• detect and log PRs"]
    run --> summary(["Workout summary<br/>duration, volume, sets, records 🏆"])

    disc([Tap Discard workout]) --> dconf{Confirm?}
    dconf -- no --> back
    dconf -- yes --> del["deleteWorkout()<br/>soft-deletes everything in it"] --> home([Gym home])
```

**Personal records** are compared only with workouts that **started earlier**, and an exercise's first-ever session sets no records.

## 5. Reviewing and editing past workouts

```mermaid
flowchart LR
    home["Gym home: History"] --> detail["Workout summary"]
    detail --> stats["Stats: duration, volume,<br/>sets, records"]
    detail --> sets["Sets per exercise<br/>with estimated 1RM"]
    detail --> edit["Edit"] --> editor["Same editor as logging,<br/>no clock or rest timer"]
    editor -- "Done" --> detail
    detail --> delete["Delete workout"] --> conf{Confirm?} -- yes --> gone["deleteWorkout()"]
```

Records on the summary are **recalculated from the data** every time (`useSessionRecords`), so editing an old workout keeps them correct.

## 6. Exercise library and custom exercises

```mermaid
flowchart TD
    lib["Exercise library<br/>65 built-in, grouped by muscle, searchable"] --> row["Tap an exercise"]
    row --> exd["Exercise detail<br/>records: heaviest, est. 1RM, most reps<br/>+ every session"]
    lib --> plus["Tap +"] --> form["New exercise form"]
    form --> unique{Name already used?}
    unique -- yes --> err["Error under the name field"] --> form
    unique -- no --> saved["createExercise()"] --> exd
    exd --> custom{Custom exercise?}
    custom -- yes --> editF["Edit → updateExercise()"]
    custom -- yes --> hide["Hide → archiveExercise()<br/>history is kept"]
    custom -- "no (built-in)" --> ro["Read-only"]
```

Built-in exercises are added by `ensureSeedExercises()` on every launch if any are missing. It never re-adds an exercise you have hidden.

## 7. Meal prep

### Planning the week

```mermaid
flowchart TD
    open([Open the Food tab]) --> planner["Meal planner: this week<br/>7 days × lunch & dinner × main & dessert"]
    planner --> week{Plan another week?}
    week -- yes --> switch["‹ / › week switcher<br/>(the week is kept in the URL)"] --> planner
    week -- no --> cell["Tap an empty or filled cell,<br/>e.g. Monday · Lunch · Main"]
    cell --> picker["Meal picker"]
    picker --> days["Tick extra days<br/>e.g. Mon to Fri for a prepped lunch"]
    days --> serv["Set servings (default 1)"]
    serv --> what{What will you eat?}
    what -- "a recipe" --> pick["Tap the recipe<br/>(the course being planned is listed first)"]
    what -- "no recipe yet" --> newR["New recipe → fill in → Save<br/>returns to the picker"] --> pick
    what -- "eating out, leftovers…" --> free["Type it under Something else → Add"]
    what -- "nothing" --> rem["Remove from the selected days"]
    pick --> save["planMeal(): one entry per ticked day,<br/>replacing what was there"]
    free --> save
    rem --> clear["clearMeal() for each ticked day"]
    save --> planner
    clear --> planner
```

### Writing a recipe

| Field               | Notes                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| Name, course        | Course decides where it is listed (Mains / Desserts)                                                           |
| Makes               | The servings the ingredient amounts are for; used for scaling                                                  |
| Prep / cook minutes | Optional                                                                                                       |
| Ingredients         | Amount · unit · "name, note". Empty amount = to taste. Names are suggested from ingredients you've used before |
| Method              | One step per line; shown numbered                                                                              |
| Notes               | Free text, e.g. "keeps 3 days in the fridge"                                                                   |

### Shopping trip

```mermaid
flowchart TD
    card([Tap the Shopping list card]) --> list["List for the week<br/>grouped Fruit & veg → Meat & fish → Dairy & eggs → …"]
    list --> how["Each line: ingredient, total amount,<br/>which recipes need it"]
    how --> tick["Tap a line to tick it<br/>toggleShoppingLine()"]
    tick --> progress["Progress bar: N of M ticked"]
    list --> extra["Add an item by hand<br/>(kitchen roll, snacks…)"]
    extra --> tick
    progress --> done{All ticked?}
    done -- no --> tick
    done -- yes --> finished(["All done"])
    list --> reset["Untick all<br/>resetShoppingTicks()"]
    planChange["You change the plan later"] -. "list updates by itself;<br/>ticks are kept" .-> list
```

### Planned meal lifecycle

```mermaid
stateDiagram-v2
    [*] --> Empty
    Empty --> Planned: pick a recipe or type a meal
    Planned --> Planned: pick something else (replaces it)
    Planned --> Empty: Remove
    note right of Planned: One entry per day + slot + course. Recipe meals add their scaled ingredients to the shopping list.
```

## 8. Breakdance

### Working through the tree

```mermaid
flowchart TD
    open([Open the Dance tab]) --> home["Home: moves clean, this week's practice,<br/>Practise next, the five branches"]
    home --> branch["Open a branch<br/>moves in tree order, locked ones greyed out"]
    branch --> move["Open a move"]
    home -- "Practise next" --> move
    move --> rate["Tap a level 0–5<br/>setMoveLevel(): saves + records the change"]
    rate --> clean{Level 3 or more?}
    clean -- yes --> unlock["Moves that need it unlock<br/>(if their other prerequisites are clean too)"]
    clean -- no --> keep["Keep practising"]
    move --> edit["Edit: rename, change branch,<br/>set which moves come first"]
    branch --> add["+ New move<br/>createMove(): end of the branch, level 0"]
```

| Level | Name          | Meaning                                          |
| ----- | ------------- | ------------------------------------------------ |
| 0     | Not started   | Not tried yet                                    |
| 1     | Learning      | Working on the basics                            |
| 2     | Getting there | Can do it slowly or with help                    |
| 3     | Clean         | Clean on its own: **unlocks the moves after it** |
| 4     | Confident     | Confident in a round                             |
| 5     | Battle-ready  | Ready for a battle, any time                     |

### Logging practice

```mermaid
flowchart TD
    start([Log practice<br/>from Home or a move]) --> when["Date (today) and time (30 min, ±5)"]
    when --> pick["Add moves: suggested first,<br/>then by branch, or search"]
    pick --> bump["Raise a move's level<br/>if it went better today"]
    bump --> notes["Notes (optional)"]
    notes --> save["Save → savePractice()<br/>session + moves + level changes,<br/>activity: practice_logged"]
    save --> back([Back where you started])
```

Tapping a session in Recent practice or the Practice log opens the same form to edit or delete it.

### Recording and comparing

```mermaid
flowchart TD
    move([A move]) --> add{Add a clip}
    add -- "Add my attempt" --> picker["iPhone picker:<br/>Take Video, Photo Library or Files"]
    add -- "Add a reference clip" --> picker
    picker --> store["Length + thumbnail read on the phone,<br/>clip stored on this device (max 300 MB)"]
    store --> grid["Shown in the move's Videos grid"]
    grid --> play["Tap: player with ¼× ½× 1× speed,<br/>type, notes, delete"]
    grid --> cmp["Compare side by side<br/>newest attempt vs newest reference"]
    cmp --> align["Pause, nudge each clip to the same moment,<br/>tap Start here on both"]
    align --> both["Play both in step, frame by frame or slowed down"]
```

Videos never leave the phone and are not part of the JSON export.

## 9. Daily learning

### A day's lesson

```mermaid
flowchart TD
    open([Open the Learn tab]) --> home["Streak, today's lesson,<br/>reviews due, lessons done, accuracy"]
    home --> today["Today's lesson: the next one you haven't done<br/>(or the one you did today)"]
    today --> read["Read: about 5 minutes, with code examples"]
    read --> quiz["Quiz: 3 questions, one at a time<br/>multiple choice · predict the output · spot the bug"]
    quiz --> answer["Tap an answer → right/wrong + explanation<br/>recordAnswer() saves it straight away"]
    answer --> more{More questions?}
    more -- yes --> quiz
    more -- no --> result["Score, completeLesson()<br/>streak +1 for today"]
    result --> rev{Questions due?}
    rev -- yes --> review["Review due questions"]
    rev -- no --> back([Back to Learn])
```

### Spaced review

```mermaid
stateDiagram-v2
    [*] --> Box2: first answer right
    [*] --> Box1: first answer wrong
    Box1 --> Box2: right (due in 3 days)
    Box2 --> Box3: right (7 days)
    Box3 --> Box4: right (14 days)
    Box4 --> Box5: right (30 days)
    Box5 --> Box5: right (30 days)
    Box2 --> Box1: wrong
    Box3 --> Box1: wrong
    Box4 --> Box1: wrong
    Box5 --> Box1: wrong
    note right of Box1: Due tomorrow. Review shows up to 10 due questions, most overdue first.
```

- You can open any lesson early from **All lessons**; finishing it counts for today's streak.
- When all 30 are done, the lesson you finished longest ago comes round again.

## 10. Settings and data export

```mermaid
flowchart TD
    s["Settings"] --> units["Weight kg/lb · Currency · Week start"]
    units --> upd["updateSetting()<br/>validated with Zod, saved instantly"]
    upd --> everywhere["Every screen re-renders<br/>with the new unit (useSettings)"]

    s --> exp["Export data"]
    exp --> build["buildExport()<br/>all tables to JSON"]
    build --> share{Can the device share files?}
    share -- "yes (iPhone)" --> sheet["Share sheet → Save to Files / iCloud Drive"]
    share -- no --> dl["Browser download"]
    sheet --> cancel{Cancelled?}
    cancel -- yes --> idle["Nothing happens"]
    cancel -- no --> okmsg["'Export ready' message"]
    dl --> okmsg
```

## 11. Install and updates

```mermaid
sequenceDiagram
    actor U as User
    participant S as Safari / Edge
    participant H as Cloudflare Pages
    participant SW as Service worker
    participant A as App

    U->>S: open the app's web address
    S->>H: download app files
    S->>SW: register service worker
    SW->>SW: cache every app file
    U->>S: Share → Add to Home Screen
    Note over U,A: From now on it opens full-screen and works offline

    Note over H: You push a new version to GitHub and Cloudflare deploys it
    U->>A: open the app
    SW->>H: check for a new version (also hourly)
    H-->>SW: new files
    SW->>A: "update ready"
    A->>U: banner: A new version is available
    U->>A: tap Update
    A->>SW: activate new version → reload
```

## 12. Lifecycles (state diagrams)

### Workout

```mermaid
stateDiagram-v2
    [*] --> InProgress: startWorkout()
    InProgress --> InProgress: add exercises / log sets / rename
    InProgress --> Completed: finishWorkout()
    InProgress --> Deleted: deleteWorkout() (Discard)
    Completed --> Completed: edit sets and exercises
    Completed --> Deleted: deleteWorkout()
    Deleted --> [*]

    note right of InProgress: endedAt = null. Only one at a time.
    note right of Deleted: deletedAt is set. Hidden everywhere, kept for sync.
```

### Set

```mermaid
stateDiagram-v2
    [*] --> Planned: addSet() / addExerciseToWorkout()
    Planned --> Planned: type values
    Planned --> Done: tick ✓ (values present)
    Done --> Planned: untick
    Planned --> Removed: delete set / finishWorkout() discards unticked
    Done --> Removed: delete set
    Removed --> [*]

    note right of Done: completedAt is set. Counts towards volume and records if it is a working set.
```

### Rest timer

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Running: a set is ticked (start 90 s)
    Running --> Running: −15 / +15
    Running --> Finished: countdown reaches 0
    Running --> Idle: Skip
    Finished --> Idle: Done, or 4 s later
    note right of Running: endsAt is kept in localStorage, so it survives reloads
```

### Exercise

```mermaid
stateDiagram-v2
    [*] --> Visible: seeded (built-in) or created (custom)
    Visible --> Visible: edit (custom only)
    Visible --> Hidden: archiveExercise()
    note right of Hidden: archivedAt is set. Not in lists or the picker. History and records are kept.
```
