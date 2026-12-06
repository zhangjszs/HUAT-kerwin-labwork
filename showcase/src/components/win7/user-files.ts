export type UserFile = {
	id: string;
	title: string;
	body: string;
	updatedAt: number;
	deletedAt: number | null;
};

export const userFilesKey = 'labos-user-files-v1';
export const userFileLimit = 20;
export const userFileTitleLimit = 100;
export const userFileBodyLimit = 20 * 1024;

const validId = (value: unknown): value is string =>
	typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/i.test(value);
const validTime = (value: unknown): value is number =>
	typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
export function userFileBytes(body: string) {
	return new TextEncoder().encode(body).length;
}

const safeTitle = (value: unknown): value is string =>
	typeof value === 'string' &&
	value.length > 0 &&
	value.length <= userFileTitleLimit &&
	value === value.trim() &&
	!/\p{Cc}/u.test(value);

function validateFile(value: unknown): UserFile | null {
	if (!value || typeof value !== 'object') return null;
	const { id, title, body, updatedAt, deletedAt } = value as Partial<UserFile>;
	if (
		!validId(id) ||
		!safeTitle(title) ||
		typeof body !== 'string' ||
		body.length > userFileBodyLimit ||
		userFileBytes(body) > userFileBodyLimit ||
		!validTime(updatedAt) ||
		!(deletedAt === null || validTime(deletedAt))
	)
		return null;
	return { id, title, body, updatedAt, deletedAt };
}

function sanitizeFiles(raw: unknown): UserFile[] {
	if (!Array.isArray(raw)) return [];
	const files = new Map<string, UserFile>();
	for (const value of raw) {
		const file = validateFile(value);
		if (!file || files.has(file.id)) continue;
		files.set(file.id, file);
		if (files.size === userFileLimit) break;
	}
	return [...files.values()];
}

export function loadUserFiles(storage?: Pick<Storage, 'getItem'>): UserFile[] {
	try {
		const raw = (storage ?? window.localStorage).getItem(userFilesKey);
		return sanitizeFiles(raw ? JSON.parse(raw) : null);
	} catch {
		return [];
	}
}

export function persistUserFiles(files: readonly UserFile[], storage?: Pick<Storage, 'setItem'>): boolean {
	try {
		(storage ?? window.localStorage).setItem(userFilesKey, JSON.stringify(sanitizeFiles(files)));
		return true;
	} catch {
		return false;
	}
}

function newId() {
	return typeof globalThis.crypto?.randomUUID === 'function'
		? globalThis.crypto.randomUUID()
		: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function saveUserFile(
	files: UserFile[],
	id: string | null,
	rawTitle: string,
	body: string,
	options: { now?: number; idFactory?: () => string } = {}
): { files: UserFile[]; file: UserFile } | null {
	const title = rawTitle.trim();
	const now = options.now ?? Date.now();
	if (
		!safeTitle(title) ||
		body.length > userFileBodyLimit ||
		userFileBytes(body) > userFileBodyLimit ||
		!validTime(now)
	)
		return null;
	const original = id === null ? null : files.find((file) => file.id === id);
	if (id !== null && (!original || original.deletedAt !== null)) return null;
	if (!original && files.length >= userFileLimit) return null;
	const canonicalId = id ?? (options.idFactory ?? newId)();
	if (!validId(canonicalId) || (!original && files.some((file) => file.id === canonicalId))) return null;
	const file: UserFile = { id: canonicalId, title, body, updatedAt: now, deletedAt: null };
	return { files: original ? files.map((entry) => (entry.id === id ? file : entry)) : [...files, file], file };
}

export function deleteUserFile(files: UserFile[], id: string, now = Date.now()) {
	if (!validTime(now) || !files.some((file) => file.id === id && file.deletedAt === null)) return files;
	return files.map((file) => (file.id === id ? { ...file, deletedAt: now } : file));
}

export function restoreUserFile(files: UserFile[], id: string, now = Date.now()) {
	if (!validTime(now) || !files.some((file) => file.id === id && file.deletedAt !== null)) return files;
	return files.map((file) => (file.id === id ? { ...file, updatedAt: now, deletedAt: null } : file));
}

export function emptyRecycleBin(files: UserFile[]) {
	return files.some((file) => file.deletedAt !== null) ? files.filter((file) => file.deletedAt === null) : files;
}

export function userFileExportName(title: string) {
	const safe =
		title
			.trim()
			.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_')
			.replace(/[. ]+$/, '') || 'Untitled';
	const name = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(safe) ? `_${safe}` : safe;
	return /\.txt$/i.test(name) ? name : `${name}.txt`;
}
