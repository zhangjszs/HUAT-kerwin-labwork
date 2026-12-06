import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
	createMineGame,
	flagMineCell,
	mineNeighbors,
	mineLevels,
	openMineCell,
} from '../src/components/win7/apps/games/minesweeper.ts';

test('neighbor indices are clipped to board edges', () => {
	assert.deepEqual(mineNeighbors(9, 0), [1, 9, 10]);
	assert.deepEqual(mineNeighbors(9, 8), [7, 16, 17]);
	assert.deepEqual(mineNeighbors(16, 255), [238, 239, 254]);
	assert.equal(mineNeighbors(9, 40).length, 8);
});

test('both levels generate exactly the requested mines while keeping first cell and neighbors safe', () => {
	for (const [level, { size, mines }] of Object.entries(mineLevels)) {
		for (const first of [0, size - 1, size * size - 1, Math.floor(size / 2) * (size + 1)]) {
			for (const rng of [() => 0, () => 0.9999999, () => 0.57]) {
				const initial = createMineGame(level);
				const game = openMineCell(initial, first, rng);
				assert.equal(
					initial.cells.some((cell) => cell.mine || cell.open),
					false
				);
				assert.equal(game.cells.length, size * size);
				assert.equal(game.cells.filter((cell) => cell.mine).length, mines);
				assert.equal(game.cells[first].near, 0);
				for (const index of [first, ...mineNeighbors(size, first)]) {
					assert.equal(game.cells[index].mine, false);
					assert.equal(game.cells[index].open, true);
				}
				for (const [index, cell] of game.cells.entries()) {
					assert.equal(cell.near, mineNeighbors(size, index).filter((neighbor) => game.cells[neighbor].mine).length);
				}
			}
		}
	}
});

test('pre-game flags preserve their cells without generating mines or starting the game', () => {
	const initial = createMineGame('beginner');
	let game = flagMineCell(initial, 1);
	assert.equal(game.status, 'ready');
	assert.equal(initial.cells[1].flagged, false);
	assert.equal(openMineCell(game, 1), game);
	game = openMineCell(game, 0, () => 0);
	assert.equal(game.cells[1].flagged, true);
	assert.equal(game.cells[1].open, false);
	assert.equal(game.cells[1].mine, false);
	assert.equal(flagMineCell(game, 0), game);
	game = flagMineCell(game, 1);
	assert.equal(openMineCell(game, 1).cells[1].open, true);
});

test('flood fill does not open a mine and stops at numbered cells', () => {
	const initial = {
		...createMineGame('beginner'),
		size: 3,
		mines: 2,
		status: 'playing',
		cells: Array.from({ length: 9 }, (_, i) => ({
			mine: i < 2,
			near: [1, 1, 1, 2, 2, 1, 0, 0, 0][i],
			open: false,
			flagged: false,
		})),
	};
	const game = openMineCell(initial, 7);
	assert.deepEqual(
		game.cells.flatMap((cell, i) => (cell.open ? [i] : [])),
		[3, 4, 5, 6, 7, 8]
	);
	assert.equal(game.status, 'playing');
	assert.equal(openMineCell(game, 2).status, 'won');
});

test('win and loss are terminal and loss preserves the exploded cell', () => {
	const initial = openMineCell(createMineGame('beginner'), 40, () => 0.5);
	const mine = initial.cells.findIndex((cell) => cell.mine);
	const lost = openMineCell(initial, mine);
	assert.equal(lost.status, 'lost');
	assert.equal(lost.exploded, mine);
	assert.equal(openMineCell(lost, 0), lost);
	assert.equal(flagMineCell(lost, mine), lost);
	let won = initial;
	for (let i = 0; i < initial.cells.length; i++) {
		if (!initial.cells[i].mine) won = openMineCell(won, i);
	}
	assert.equal(won.status, 'won');
	assert.equal(won.exploded, null);
	assert.equal(openMineCell(won, mine), won);
});
