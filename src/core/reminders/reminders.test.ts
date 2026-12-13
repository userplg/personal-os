import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newRecordBase } from '@/core/db';
import { createTestDb } from '@/test/testDb';
import { readReminderConfig, updateReminderConfig } from './config';
import { syncLearningDone } from './push';

const NOON = new Date(2026, 11, 14, 12).getTime();

describe('reminder config', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to off with no key', () => {
    expect(readReminderConfig()).toEqual({ enabled: false, token: null, reportedDate: null });
  });

  it('keeps changes and ignores junk', () => {
    updateReminderConfig({ enabled: true, token: 'abc' });
    expect(readReminderConfig()).toEqual({ enabled: true, token: 'abc', reportedDate: null });
    expect(readReminderConfig()).toBe(readReminderConfig()); // stable for React
    localStorage.setItem('personal-os.reminders', '{not json');
    expect(readReminderConfig().enabled).toBe(false);
  });
});

describe('syncLearningDone', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    fetchMock = vi.fn(async () => new Response('{"ok":true}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  async function dbWithLessonOn(date: string | null) {
    const database = createTestDb();
    if (date) {
      await database.learningCompletions.add({
        ...newRecordBase(NOON),
        topicId: 't1',
        localDate: date,
        completedAt: NOON,
        correct: 3,
        total: 3,
      });
    }
    return database;
  }

  it('does nothing while reminders are off', async () => {
    const database = await dbWithLessonOn('2026-12-14');
    expect(await syncLearningDone(database, NOON)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports today's finished lesson once", async () => {
    updateReminderConfig({ enabled: true, token: 'key' });
    const database = await dbWithLessonOn('2026-12-14');
    expect(await syncLearningDone(database, NOON)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/reminders/done');
    expect(init.body).toBe('{"date":"2026-12-14"}');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer key');
    expect(await syncLearningDone(database, NOON)).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("doesn't report when no lesson was finished today", async () => {
    updateReminderConfig({ enabled: true, token: 'key' });
    const database = await dbWithLessonOn('2026-12-13');
    expect(await syncLearningDone(database, NOON)).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('retries later when offline', async () => {
    updateReminderConfig({ enabled: true, token: 'key' });
    const database = await dbWithLessonOn('2026-12-14');
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    expect(await syncLearningDone(database, NOON)).toBe(false);
    expect(readReminderConfig().reportedDate).toBeNull();
    expect(await syncLearningDone(database, NOON)).toBe(true);
    expect(readReminderConfig().reportedDate).toBe('2026-12-14');
  });
});
