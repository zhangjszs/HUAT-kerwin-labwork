export type SearchLabProject = {
	courseId: string;
	courseTitle: { zh: string; en: string };
	slug: string;
	subLabs?: readonly { id: string; title: string; summary: string; codePath?: string }[];
};
export type SearchText = { text: string; keywords: string[] };
export const knowledgeAliases: Readonly<Record<string, readonly string[]>>;
export function normalizeSearch(value: string): string;
export function searchWords(value: string): string[];
export function rankSearch<T extends SearchText>(entries: readonly T[], query: string, limit?: number): T[];
export function makeLabEntries(
	projects: readonly SearchLabProject[],
	t: (zh: string, en: string) => string
): (SearchText & { target: { id: 'explorer'; slug: string; lab: string }; category: string })[];

type SearchArchive = {
	slug: string;
	title: string;
	description: { zh: string; en: string };
	tags: string[];
};
type SearchProject = SearchLabProject & SearchArchive & { keywords: string[]; tech: string[] };
type ArchiveTarget = { id: 'explorer' | 'reader'; slug: string; lab?: string };
export function makeContentEntries(
	projects: readonly SearchProject[],
	articles: readonly SearchArchive[],
	t: (zh: string, en: string) => string
): (SearchText & { target: ArchiveTarget; category: string })[];
export function resolveArchiveTarget(
	projects: readonly { slug: string; subLabs?: readonly { id: string }[] }[],
	articles: readonly { slug: string }[],
	slug: string,
	lab: string | null
): ArchiveTarget | null;
