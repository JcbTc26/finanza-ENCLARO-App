/*
 * ABOUT-01, a permanent product standard (docs/DESIGN_SYSTEM.md): the only
 * source of developer and support metadata. Pages read it from here.
 */

export const developer = {
  name: 'Jose Carlos Dev',
  email: 'josec.devop@gmail.com',
  website: 'https://jcsosamedinadev.netlify.app/',
  github: 'https://github.com/JcbTc26',
} as const;

/**
 * IP-01. First year of development, from the repository history (first commit,
 * 2026-12-28). The last year is always computed, never written by hand.
 */
export const COPYRIGHT_SINCE = 2026;

export const copyrightYears = (year: number) =>
  year > COPYRIGHT_SINCE
    ? `${COPYRIGHT_SINCE}–${year}`
    : String(COPYRIGHT_SINCE);

/**
 * A mail link that carries only the application name, its version and the kind
 * of message. Invariant: never add a body, answers, budget figures or logs; the
 * person decides what to write.
 */
export const supportMail = (version: string, topic?: 'Bug' | 'Idea') =>
  `mailto:${developer.email}?subject=` +
  encodeURIComponent(`ENCLARO ${version}${topic ? ` - ${topic}` : ''}`);

/**
 * Open-source components shipped to the browser. Their licence texts are read
 * from the installed packages when the About page is built; add a line here
 * and there when a runtime dependency is added.
 */
export const thirdParty = [
  { id: 'astro', name: 'Astro', licence: 'MIT' },
  { id: '@astrojs/react', name: '@astrojs/react', licence: 'MIT' },
  { id: 'react', name: 'React', licence: 'MIT' },
  { id: 'react-dom', name: 'React DOM', licence: 'MIT' },
  { id: 'scheduler', name: 'Scheduler', licence: 'MIT' },
  { id: 'zod', name: 'Zod', licence: 'MIT' },
  { id: '@fontsource/manrope', name: 'Manrope', licence: 'OFL-1.1' },
] as const;
