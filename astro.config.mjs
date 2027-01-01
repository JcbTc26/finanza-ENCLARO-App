import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import pwa from './scripts/pwa.mjs';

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

export default defineConfig({
  integrations: [react(), devPrototype, pwa],
  output: 'static',
  devToolbar: { enabled: false },
});
