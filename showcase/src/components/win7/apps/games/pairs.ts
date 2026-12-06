export type PairsSize = 4 | 6;
export type PairsState = {
	size: PairsSize;
	deck: number[];
	open: number[];
	matched: number[];
	moves: number;
	startedAt: number | null;
	finishedAt: number | null;
};

export function newPairs(size: PairsSize, random: () => number = Math.random): PairsState {
	const deck = Array.from({ length: size * size }, (_, index) => Math.floor(index / 2));
	for (let i = deck.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[deck[i], deck[j]] = [deck[j], deck[i]];
	}
	return { size, deck, open: [], matched: [], moves: 0, startedAt: null, finishedAt: null };
}

export function flipPair(state: PairsState, index: number, now: number): PairsState {
	if (
		!Number.isInteger(index) ||
		index < 0 ||
		index >= state.deck.length ||
		state.finishedAt !== null ||
		state.open.length >= 2 ||
		state.open.includes(index) ||
		state.matched.includes(index)
	)
		return state;
	const { open, matched } = state;
	if (!open.length) return { ...state, open: [index], startedAt: state.startedAt ?? now };
	const moves = state.moves + 1;
	if (state.deck[open[0]] !== state.deck[index]) return { ...state, open: [...open, index], moves };
	const nextMatched = [...matched, open[0], index];
	return {
		...state,
		open: [],
		matched: nextMatched,
		moves,
		finishedAt: nextMatched.length === state.deck.length ? now : null,
	};
}

export const PairsDelay = 650;

export function hideMismatch(state: PairsState): PairsState {
	return state.open.length === 2 ? { ...state, open: [] } : state;
}

export function pairsSeconds(state: PairsState, now: number) {
	return state.startedAt === null ? 0 : Math.max(0, Math.floor(((state.finishedAt ?? now) - state.startedAt) / 1000));
}
