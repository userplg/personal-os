import { describe, expect, it } from 'vitest';
import { parseLesson, QUESTION_TYPES } from '../domain';
import { JAVA_PACK } from './java';
import { loadPack } from './loadPack';

/*
 * Guards for hand- or AI-written content: these catch the mistakes that would
 * otherwise only show up as a broken lesson on the phone.
 */

describe('Java content pack', () => {
  const topics = JAVA_PACK.topics;
  const questions = topics.flatMap((topic) => topic.questions.map((q) => ({ topic, q })));

  it('has 30 lessons with unique ids', () => {
    expect(topics).toHaveLength(30);
    expect(new Set(topics.map((t) => t.id)).size).toBe(topics.length);
    expect(new Set(questions.map(({ q }) => q.id)).size).toBe(questions.length);
  });

  it('gives every lesson a title, summary, body and at least 3 questions', () => {
    for (const topic of topics) {
      expect(topic.id, topic.id).toMatch(/^java-[a-z0-9-]+$/);
      expect(topic.title.trim(), topic.id).not.toBe('');
      expect(topic.summary.trim(), topic.id).not.toBe('');
      expect(topic.body.length, topic.id).toBeGreaterThan(300);
      expect(topic.questions.length, topic.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('has well-formed questions', () => {
    for (const { topic, q } of questions) {
      expect(q.id.startsWith(`${topic.id}-`), q.id).toBe(true);
      expect(QUESTION_TYPES, q.id).toContain(q.type);
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(3);
      expect(q.options.length, q.id).toBeLessThanOrEqual(5);
      expect(new Set(q.options).size, `${q.id} has duplicate options`).toBe(q.options.length);
      expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, q.id).toBe(
        true,
      );
      expect(q.explanation.trim().length, q.id).toBeGreaterThan(20);
      if (q.type !== 'mcq') expect(q.code?.trim(), `${q.id} needs code`).toBeTruthy();
    }
  });

  it('has lesson bodies whose code fences are all closed', () => {
    for (const topic of topics) {
      const fences = topic.body.split('\n').filter((line) => /^```/.test(line.trim()));
      expect(fences.length % 2, `${topic.id} has an unclosed code fence`).toBe(0);
      const blocks = parseLesson(topic.body);
      expect(
        blocks.some((b) => b.kind === 'code'),
        `${topic.id} has no code example`,
      ).toBe(true);
    }
  });

  it('loads lazily through loadPack', async () => {
    expect((await loadPack()).topics).toHaveLength(30);
  });
});
