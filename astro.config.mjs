// @ts-check
import { defineConfig } from 'astro/config';

// The site is served from GitHub Pages under /rsr-league/.
// Every internal link must go through src/lib/paths.ts so `base` is respected.
export default defineConfig({
  site: 'https://giorusishvili.github.io',
  base: '/rsr-league',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory' },
});
