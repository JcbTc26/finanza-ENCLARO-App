import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import { copyrightYears, developer, supportMail, thirdParty } from './about';

describe('ABOUT-01', () => {
  it('builds support links that carry no data of the person', () => {
    for (const topic of [undefined, 'Bug', 'Idea'] as const) {
      const url = new URL(supportMail('1.2.3', topic));
      expect(url.pathname).toBe(developer.email);
      expect([...url.searchParams.keys()]).toEqual(['subject']);
      expect(url.searchParams.get('subject')).toBe(
        topic ? `ENCLARO 1.2.3 - ${topic}` : 'ENCLARO 1.2.3',
      );
    }
  });

  it('ranges the copyright from the first year to the current one', () => {
    expect(copyrightYears(2026)).toBe('2026');
    expect(copyrightYears(2031)).toBe('2026–2031');
  });

  it('lists the licence of every runtime dependency', () => {
    const listed = thirdParty.map((p) => p.id as string);
    for (const name of Object.keys(pkg.dependencies))
      expect(listed).toContain(name);
    for (const { id, licence } of thirdParty) {
      const manifest = JSON.parse(
        readFileSync(`node_modules/${id}/package.json`, 'utf8'),
      );
      expect(manifest.license).toBe(licence);
      // The repository notices must credit the same components.
      expect(readFileSync('THIRD_PARTY_NOTICES.md', 'utf8')).toContain(
        `## ${id} ${manifest.version}`,
      );
    }
  });

  it('keeps developer metadata in one place', () => {
    const page = readFileSync('src/pages/acerca-de.astro', 'utf8');
    for (const value of Object.values(developer))
      expect(page).not.toContain(value);
  });
});
