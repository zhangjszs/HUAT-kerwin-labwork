// @ts-check
import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
	site: 'https://huat-kerwin-labwork.pages.dev',
	// Preserve the existing course rendering instead of Astro 7's new parser/whitespace defaults.
	compressHTML: true,
	integrations: [mdx(), sitemap()],
	markdown: {
		processor: unified({ gfm: false, smartypants: false }),
		shikiConfig: {
			theme: 'github-dark',
		},
	},
});
