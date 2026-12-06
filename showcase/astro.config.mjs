// @ts-check
import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
	site: 'https://huat-kerwin-labwork.pages.dev',
	// Keep GitHub-style tables while retaining literal punctuation for course text.
	compressHTML: true,
	integrations: [mdx(), sitemap(), react()],
	markdown: {
		processor: unified({ gfm: true, smartypants: false }),
		shikiConfig: {
			theme: 'github-dark',
		},
	},
});
