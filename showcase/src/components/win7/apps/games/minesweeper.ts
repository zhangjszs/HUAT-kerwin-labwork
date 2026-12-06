export const mineLevels = {
	beginner: { size: 9, mines: 10 },
	intermediate: { size: 16, mines: 40 },
} as const;

export type MineLevel = keyof typeof mineLevels;
export type MineStatus = 'ready' | 'playing' | 'won' | 'lost';
export type MineCell = { mine: boolean; near: number; open: boolean; flagged: boolean };
export type MineGame = {
	size: number;
	mines: number;
	cells: MineCell[];
	status: MineStatus;
	exploded: number | null;
};

export function createMineGame(level: MineLevel): MineGame {
	const { size, mines } = mineLevels[level];
	return {
		size,
		mines,
		cells: Array.from({ length: size * size }, () => ({
			mine: false,
			near: 0,
			open: false,
			flagged: false,
		})),
		status: 'ready',
		exploded: null,
	};
}

export function mineNeighbors(size: number, index: number): number[] {
	const x = index % size;
	const y = Math.floor(index / size);
	const neighbors: number[] = [];
	for (let dy = -1; dy <= 1; dy++) {
		for (let dx = -1; dx <= 1; dx++) {
			if (!dx && !dy) continue;
			const nextX = x + dx;
			const nextY = y + dy;
			if (nextX >= 0 && nextX < size && nextY >= 0 && nextY < size) {
				neighbors.push(nextY * size + nextX);
			}
		}
	}
	return neighbors;
}

export function flagMineCell(game: MineGame, index: number): MineGame {
	const cell = game.cells[index];
	if (!cell || cell.open || game.status === 'won' || game.status === 'lost') return game;
	if (!cell.flagged && game.cells.filter(({ flagged }) => flagged).length >= game.mines) return game;
	const cells = game.cells.slice();
	cells[index] = { ...cell, flagged: !cell.flagged };
	return { ...game, cells };
}

function seedMines(game: MineGame, first: number, random: () => number): MineCell[] {
	const protectedCells = new Set([first, ...mineNeighbors(game.size, first)]);
	const candidates = game.cells.flatMap((_, index) => (protectedCells.has(index) ? [] : [index]));
	const cells = game.cells.map((cell) => ({ ...cell }));
	for (let i = 0; i < game.mines; i++) {
		const j = i + Math.floor(random() * (candidates.length - i));
		[candidates[i], candidates[j]] = [candidates[j], candidates[i]];
		cells[candidates[i]].mine = true;
	}
	for (const [index, cell] of cells.entries()) {
		cell.near = mineNeighbors(game.size, index).filter((n) => cells[n].mine).length;
	}
	return cells;
}

export function openMineCell(game: MineGame, index: number, random: () => number = Math.random): MineGame {
	const cell = game.cells[index];
	if (!cell || cell.open || cell.flagged || game.status === 'won' || game.status === 'lost') {
		return game;
	}
	const cells = game.status === 'ready' ? seedMines(game, index, random) : game.cells.slice();
	if (cells[index].mine) {
		return { ...game, cells, status: 'lost', exploded: index };
	}
	const queue = [index];
	for (let head = 0; head < queue.length; head++) {
		const target = queue[head];
		const next = cells[target];
		if (next.open || next.flagged || next.mine) continue;
		cells[target] = { ...next, open: true };
		if (next.near === 0) queue.push(...mineNeighbors(game.size, target));
	}
	const won = cells.every((item) => item.mine || item.open);
	return { ...game, cells, status: won ? 'won' : 'playing' };
}
