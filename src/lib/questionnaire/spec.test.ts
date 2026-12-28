import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { blocks, deficitQuestion } from './catalog';

it('documents every question in the specification', () => {
  const spec = readFileSync('docs/P01-QUESTIONNAIRE-SPEC.md', 'utf8');
  const all = [...blocks.flatMap((b) => b.questions), deficitQuestion];
  expect(all.filter((q) => !spec.includes(`\`${q.id}\``))).toEqual([]);
});
