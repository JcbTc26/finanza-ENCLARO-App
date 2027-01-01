import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  SUPPORT_COMPLIANCE_VERIFIED,
  SUPPORT_OWNER_AUTHORISED,
  SUPPORT_URL,
  supportVisible,
} from './support';

describe('MON-01: voluntary support', () => {
  // Changing this expectation publishes the link: do it only once the
  // compliance items in docs/ROADMAP.md (MON-01) are closed.
  it('is authorised, but not published while compliance is open', () => {
    expect(SUPPORT_OWNER_AUTHORISED).toBe(true);
    expect(SUPPORT_COMPLIANCE_VERIFIED).toBe(false);
    expect(supportVisible(false)).toBe(false);
    expect(supportVisible(true)).toBe(true);
    expect(supportVisible(false, 'web', true)).toBe(true);
  });

  it('never appears outside the web', () => {
    for (const platform of ['android', 'ios', '']) {
      expect(supportVisible(true, platform, true)).toBe(false);
    }
  });

  it('points to Ko-fi over https, with nothing attached to the address', () => {
    const url = new URL(SUPPORT_URL);
    expect(url.protocol).toBe('https:');
    expect(url.host).toBe('ko-fi.com');
    expect(url.pathname).toBe('/josecarlosdev');
    expect(url.search + url.hash).toBe('');
  });

  it('is rendered only through the gate, on the about page', () => {
    const component = readFileSync(
      'src/components/SupportProject.astro',
      'utf8',
    );
    expect(component).toContain('supportVisible(');
    expect(component).toContain('import.meta.env.PUBLIC_APP_PLATFORM');
    expect(component).toContain('rel="noopener noreferrer"');
    expect(component).not.toMatch(/<script|<iframe/i);
    for (const file of [
      'src/layouts/BaseLayout.astro',
      'src/pages/index.astro',
    ]) {
      expect(readFileSync(file, 'utf8')).not.toMatch(/ko-?fi|SUPPORT_URL/i);
    }
  });
});
