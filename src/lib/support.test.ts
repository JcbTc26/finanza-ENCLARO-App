import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SUPPORT_AUTHORISED, SUPPORT_URL, supportVisible } from './support';

describe('MON-01: voluntary support', () => {
  it('stays out of production until it is authorised', () => {
    expect(SUPPORT_AUTHORISED).toBe(false);
    expect(supportVisible(false)).toBe(false);
    expect(supportVisible(true)).toBe(true);
    expect(supportVisible(false, true)).toBe(true);
  });

  it('points to Ko-fi over https, with nothing attached to the address', () => {
    const url = new URL(SUPPORT_URL);
    expect(url.protocol).toBe('https:');
    expect(url.host).toBe('ko-fi.com');
    expect(url.pathname).toBe('/josecarlosdev');
    expect(url.search + url.hash).toBe('');
  });

  it('is rendered only through the gate, as an isolated external link', () => {
    const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
    expect(layout).toContain('supportVisible(import.meta.env.DEV)');
    expect(layout).toContain('rel="noopener noreferrer"');
    expect(layout).not.toMatch(/<script[^>]*ko-?fi|<iframe/i);
  });
});
