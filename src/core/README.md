# core/

Shared services with **no UI**, used by every feature. Nothing in here imports from `features/` or `ui/`.

| Folder        | What it does                                                                                                                                  | Main exports                                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `db/`         | The Dexie database (schema versions) and all record types                                                                                     | `db`, `PersonalOsDb`, `newRecordBase()`, `…Record` types                                                                                                                  |
| `activity/`   | Shared event log that connects modules                                                                                                        | `recordActivity()`                                                                                                                                                        |
| `settings/`   | Typed app settings (Zod, with defaults)                                                                                                       | `useSettings()`, `useUpdateSetting()`, `readSettings()`, `updateSetting()`                                                                                                |
| `export/`     | Export everything as JSON (share sheet or download), and import it back by merging (newer edit wins); video files (`mediaFiles`) are left out | `buildExport()`, `saveExport()`, `parseExport()`, `importData()`                                                                                                          |
| `storage/`    | Ask the browser to keep our data; report usage                                                                                                | `requestPersistentStorage()`, `getStorageStatus()`, `isInstalledApp()`                                                                                                    |
| `reminders/`  | Daily learning reminder: push subscription, and telling the server the lesson is done (see docs/reminders.md)                                 | `enableReminders()`, `disableReminders()`, `sendTestReminder()`, `syncLearningDone()`, `useReminderConfig()`                                                              |
| `monitoring/` | Sentry crash reporting, off unless `VITE_SENTRY_DSN` is set                                                                                   | `initMonitoring()`, `reportError()`                                                                                                                                       |
| `lib/`        | Small pure helpers                                                                                                                            | `newId()`, `toLocalDate()`, `addDays()`, `startOfWeek()`, `fromKg()`, `toKg()`, `formatWeight()`, `formatMoney()`, `formatBytes()`, `lazyScreens()` (lazy feature routes) |

## Database in one minute

- One database, `personal-os`, defined in `db/db.ts`.
- **Schema changes = a new `this.version(n)` block.** Never edit an old one. See [adding a feature §5](../../docs/adding-a-feature.md#5-example-c-change-the-database-schema-new-index-or-table).
- Records extend `BaseRecord`: UUIDv7 `id`, `createdAt`, `updatedAt`, and `deletedAt` for soft deletes.
- Tests create isolated databases with `createTestDb()` from `src/test/testDb.ts`.

ER diagram and type diagram: [developer guide §8–9](../../docs/developer-guide.md#8-the-data-model).
