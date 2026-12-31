/*
 * MON-01: voluntary support. A plain link: no SDK, no script and nothing sent.
 * Web only; native apps have their own store rules (see docs/ROADMAP.md).
 */
export const SUPPORT_URL = 'https://ko-fi.com/josecarlosdev';

/** MON-01B: the product owner authorises support on the standalone website. */
export const SUPPORT_OWNER_AUTHORISED = true;

/**
 * Legal, privacy and tax requirements still open (docs/ROADMAP.md, MON-01).
 * While false, published builds show no link.
 */
export const SUPPORT_COMPLIANCE_VERIFIED = false;

/**
 * Only the web may show it. A native build sets PUBLIC_APP_PLATFORM, and
 * anything other than "web" keeps it hidden until store rules are verified.
 */
export const supportVisible = (
  dev: boolean,
  platform = 'web',
  released = SUPPORT_OWNER_AUTHORISED && SUPPORT_COMPLIANCE_VERIFIED,
) => platform === 'web' && (dev || released);
