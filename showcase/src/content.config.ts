import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const assignmentBrief = z.object({
	summary: z.string().min(1),
	requirements: z.array(z.string().min(1)),
	constraints: z.array(z.string().min(1)).optional(),
	sourceNote: z.string().min(1).optional(),
});

const subLab = z.object({
	id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
	title: z.string().min(1),
	summary: z.string().min(1),
	// A GitHub blob link is always local to the repository, never a URL or traversal.
	codePath: z
		.string()
		.refine(
			(path) =>
				!/[\\?#:\p{Cc}]/u.test(path) &&
				path.split('/').every((segment) => segment.trim().length > 0 && segment !== '.' && segment !== '..'),
			'Expected a repository-relative source file path'
		)
		.optional(),
});

export const collections = {
	projects: defineCollection({
		loader: glob({ base: './src/content/projects', pattern: '**/*.mdx' }),
		schema: z.object({
			title: z.string(),
			description: z.string(),
			repoPath: z.string(),
			tags: z.array(z.string()),
			keywords: z.array(z.string()),
			techStack: z.array(z.string()),
			screenshotsDir: z.string(),
			codeSnippets: z.array(z.string()).optional(),
			demoUrl: z.string().optional(),
			externalDeployUrl: z.string().optional(),
			featured: z.boolean().default(false),
			date: z.string().optional(),
			domain: z.enum(['cs-fundamentals', 'systems', 'software-web', 'data-ai', 'icv']).optional(),
			courseType: z.enum(['course-design', 'lab-series', 'case-study', 'materials']).optional(),
			term: z.string().min(1).optional(),
			assignmentBrief: assignmentBrief.optional(),
			subLabs: z
				.array(subLab)
				.refine((labs) => new Set(labs.map((lab) => lab.id)).size === labs.length, 'Sub-lab IDs must be unique')
				.optional(),
			difficulty: z.enum(['入门', '进阶', '深度']).optional(),
			status: z.enum(['Completed', 'In Progress', 'Archived']).optional().default('Completed'),
			architecture: z.string().optional(),
			challenges: z.array(z.string()).optional(),
			lessons: z.array(z.string()).optional(),
		}),
	}),
	'deep-dives': defineCollection({
		loader: glob({ base: './src/content/deep-dives', pattern: '**/*.mdx' }),
		schema: z.object({
			title: z.string(),
			description: z.string(),
			date: z.string().optional(),
			tags: z.array(z.string()).optional().default([]),
			relatedProject: z.string().optional(),
		}),
	}),
};
