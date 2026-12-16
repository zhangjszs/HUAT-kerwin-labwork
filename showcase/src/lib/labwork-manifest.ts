import { getCollection } from 'astro:content';

import { buildCourseCatalog } from './course-catalog';
import { siteLinks } from './site-links';

const { source } = siteLinks;

function safeHttps(value?: string): string | undefined {
	if (!value) return;
	try {
		const url = new URL(value);
		if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
	} catch {
		// Optional malformed URLs are not exposed as executable links.
	}
}

const summaries: Record<string, string> = {
	'automotive-introduction': 'Course assignments and reference slides on automotive engineering.',
	'project-management': 'Project management assignments and reference material.',
	spss: 'SPSS course paper template and reference material.',
	'algorithm-design-analysis': 'Algorithm design, complexity and implementation exercises.',
	'android-mobile-development': 'Android labs and coursework covering application development.',
	'c-course-design': 'Course projects implemented in C.',
	'compiler-principles': 'Compiler principles and language-processing labs.',
	'computer-network': 'Computer networking experiments and protocol exercises.',
	'computer-organization':
		'Four TEC-4 labs covering the ALU, dual-port SRAM, register-file datapath, and microprogram control.',
	'data-analysis-course-design': 'Course design in data processing, analysis and presentation.',
	'data-analysis-visualization': 'Notebook labs in housing-data analysis, customer segmentation, and visualization.',
	'data-collection-preprocessing':
		'Notebook exercises in data collection, parsing, preprocessing, and data-pipeline configuration.',
	'data-structures-course-design': 'Data structures course design with a visual maze and pathfinding.',
	'data-structures': 'Implementations and experiments for fundamental data structures.',
	database: 'Database coursework with SQL and data modeling.',
	'embedded-systems':
		'Embedded Linux labs covering cross-compilation, a virtual character device, and a Qt calculator.',
	'forestblog-master': 'A web application case study based on ForestBlog.',
	huatjavaweblab: 'Java Web coursework and implementation notes.',
	'intelligent-connected-vehicle-course-design': 'Course design for intelligent and connected vehicles.',
	'intelligent-connected-vehicle': 'Course labs and notes on intelligent and connected vehicles.',
	'java-course-design': 'Java application course design and implementation.',
	'linux-system-application':
		'Six Linux labs covering command-line tools, vi, Bash scripting, multi-file C builds, and system administration.',
	'microcomputer-course-design': 'Microcomputer and interface course design.',
	'microcomputer-principles':
		'Six 8086 assembly labs on DOS strings, decimal addition, I/O, timer interrupts, seven-segment displays, and sampled audio.',
	'ml-practice': 'Machine learning experiments and practice.',
	'operating-system': 'Process management, memory allocation, synchronization, files and deadlock avoidance.',
	'school-java-homework': 'Java programming assignments.',
	'software-engineering':
		'A C++ phone-format exercise and course design archives for campus resale and ticket booking.',
	'maze-algorithms': 'Maze generation and an illustrated comparison of DFS, BFS and A* search.',
	'red-congestion-control': 'A deep dive into Random Early Detection for congestion control.',
	'ssm-architecture': 'A walk through the Spring, Spring MVC and MyBatis architecture.',
	'titanic-feature-engineering': 'A worked example of Titanic dataset feature engineering.',
};

export async function buildLabworkManifest() {
	const [projects, articles] = await Promise.all([getCollection('projects'), getCollection('deep-dives')]);
	const courseGroups = buildCourseCatalog(projects);
	const courses = new Map(courseGroups.flatMap((group) => group.courses.map((course) => [course.archiveSlug, course])));
	return {
		courseGroups,
		projects: projects.map(({ id, data }) => ({
			slug: id,
			courseId: courses.get(id)!.id,
			courseTitle: courses.get(id)!.title,
			keywords: data.keywords,
			archiveStatus: data.status,
			title: data.title,
			description: { zh: data.description, en: summaries[id] ?? data.description },
			tags: data.tags,
			tech: data.techStack,
			domain: data.domain,
			courseType: data.courseType,
			term: data.term,
			date: data.date,
			difficulty: data.difficulty,
			assignmentBrief: data.assignmentBrief,
			subLabs: data.subLabs?.map((lab) => ({
				...lab,
				labId: `${courses.get(id)!.id}:${lab.id}`,
				verification: 'not-run' as const,
			})),
			url: `/projects/${id}/`,
			source: `${source}/tree/main/${data.repoPath.split('/').map(encodeURIComponent).join('/')}`,
			demo: safeHttps(data.demoUrl) ?? safeHttps(data.externalDeployUrl),
		})),
		articles: articles.map(({ id, data }) => ({
			slug: id,
			title: data.title,
			description: { zh: data.description, en: summaries[id] ?? data.description },
			tags: data.tags,
			url: `/deep-dives/${id}/`,
			date: data.date,
			relatedProject: data.relatedProject,
		})),
		about: '/about/',
		...siteLinks,
	};
}

export type LabworkManifest = Awaited<ReturnType<typeof buildLabworkManifest>>;
