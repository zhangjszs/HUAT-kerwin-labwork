import { useEffect, useState } from 'react';
import type { Translate } from '../../model';
import type { Sound } from '../../sound';

export type GameProps = { t: Translate; play: (sound: Exclude<Sound, 'startup'>) => void };
export type Score = { seconds: number; moves?: number };

export function useElapsed(startedAt: number | null, endedAt: number | null = null) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		if (startedAt === null || endedAt !== null) return;
		const interval = window.setInterval(() => setNow(Date.now()), 250);
		return () => window.clearInterval(interval);
	}, [startedAt, endedAt]);
	return startedAt === null ? 0 : Math.max(0, Math.floor(((endedAt ?? now) - startedAt) / 1000));
}

function readScore(key: string): Score | null {
	try {
		const item: Score | null = JSON.parse(localStorage.getItem(key) ?? 'null');
		if (!item || !Number.isSafeInteger(item.seconds) || item.seconds < 0) return null;
		if (item.moves !== undefined && (!Number.isSafeInteger(item.moves) || item.moves < 0)) return null;
		return item;
	} catch {
		return null;
	}
}

export function useBest(mode: string): [Score | null, (score: Score) => void] {
	const key = 'labos-game-best:' + mode;
	const [memory, setMemory] = useState<Record<string, Score>>({});
	const current = memory[key] ?? readScore(key);
	return [
		current,
		(score) => {
			const moves = score.moves !== undefined && current?.moves !== undefined ? score.moves - current.moves : 0;
			if (current && (moves > 0 || (moves === 0 && score.seconds >= current.seconds))) return;
			setMemory((marks) => ({ ...marks, [key]: score }));
			try {
				localStorage.setItem(key, JSON.stringify(score));
			} catch {
				// A private or restricted browser still keeps the current window's results.
			}
		},
	];
}
