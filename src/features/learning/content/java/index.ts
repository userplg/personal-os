import type { ContentPack } from '../../domain';
import { JAVA_PART_1 } from './part1';
import { JAVA_PART_2 } from './part2';
import { JAVA_PART_3 } from './part3';

/**
 * The Java language track for experienced developers. Lessons are taken in
 * this order. Bump `version` when lessons change; never rename or reuse ids.
 */
export const JAVA_PACK: ContentPack = {
  id: 'java',
  title: 'Java',
  version: 1,
  topics: [...JAVA_PART_1, ...JAVA_PART_2, ...JAVA_PART_3],
};
