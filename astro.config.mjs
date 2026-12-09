// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/** After build: lazy-load the (many) images inside imported posts. */
const lazyPostImages = {
  name: 'lazy-post-images',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html'));
      for (const f of files) {
        const path = join(root, f);
        const html = await readFile(path, 'utf8');
        const out = html.replaceAll('<img src="/images/posts/', '<img loading="lazy" decoding="async" src="/images/posts/');
        if (out !== html) await writeFile(path, out);
      }
    },
  },
};

export default defineConfig({
  site: 'https://www.smithsme.com',
  trailingSlash: 'always',
  integrations: [sitemap(), lazyPostImages],
});
