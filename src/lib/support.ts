/*
 * MON-01: voluntary support. A plain link: no SDK, no script and nothing sent.
 * Web only; native apps have their own store rules (see docs/ROADMAP.md).
 */
export const SUPPORT_URL = 'https://ko-fi.com/josecarlosdev';

/**
 * Production stays without the link until the pending requirements are
 * verified and the owner authorises it. Changing this is that authorisation.
 */
export const SUPPORT_AUTHORISED = false;

export const supportVisible = (dev: boolean, authorised = SUPPORT_AUTHORISED) =>
  dev || authorised;
