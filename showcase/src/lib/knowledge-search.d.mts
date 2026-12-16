export type SearchLabProject = {
	courseId: string;
	courseTitle: { zh: string; en: string };
	slug: string;
	subLabs?: readonly { id: string; title: string; summary: string; codePath?: string }[];
};
export type SearchText = { text: string; keywords: string[] };
export const knowledgeAliases: Readonly<Record<string, readonly string[]>>;
export function normalizeSearch(value: string): string;
export function rankSearch<T extends SearchText>(entries: readonly T[], query: string, limit?: number): T[];
export function makeLabEntries(
	projects: readonly SearchLabProject[],
	t: (zh: string, en: string) => string
): (SearchText & { target: { id: 'explorer'; slug: string; lab: string }; category: string })[];
