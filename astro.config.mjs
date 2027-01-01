import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import process from 'node:process';
import pwa from './scripts/pwa.mjs';
import seo, { siteUrl } from './scripts/seo.mjs';

// A page under src/pages would ship its script even without a route.
const devPrototype = {
  name: 'dev-prototype',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      injectRoute({
        pattern: '/prototipo/evaluacion',
        entrypoint: './src/prototype/evaluacion.astro',
      });
    },
  },
};

// FM-02: the financial manager is not public. It exists in development, and in
// a build only with PUBLIC_MANAGER_PREVIEW=true; otherwise neither its page nor
// its code is part of the site.
const manager = {
  name: 'manager-preview',
  hooks: {
    'astro:config:setup': ({ command, injectRoute, updateConfig }) => {
      const enabled =
        command === 'dev' || process.env.PUBLIC_MANAGER_PREVIEW === 'true';
      updateConfig({
        vite: { define: { __MANAGER__: JSON.stringify(enabled) } },
      });
      if (!enabled) return;
      injectRoute({
        pattern: '/gestor',
        entrypoint: './src/manager/gestor.astro',
      });
    },
  },
};

const site = siteUrl(process.env.PUBLIC_SITE_URL);

export default defineConfig({
  ...(site && { site }),
  integrations: [react(), devPrototype, manager, seo(site), pwa],
  output: 'static',
  devToolbar: { enabled: false },
});
