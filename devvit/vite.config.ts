import { defineConfig } from 'vite';

import { devvit } from '@devvit/start/vite';

// I kept the game as plain HTML, CSS and JavaScript in src/client, no framework and no build of its own. Vite and the Devvit plugin copy it to dist/client and bundle my server to dist/server. I did not add React here, the game works as it is.
export default defineConfig({
  plugins: [devvit()],
});
