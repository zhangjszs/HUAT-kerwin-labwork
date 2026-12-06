import assert from 'node:assert/strict';
import test from 'node:test';
import { flipPair, hideMismatch, newPairs, PairsDelay, pairsSeconds } from '../src/components/win7/apps/games/pairs.ts';

test('both board sizes contain exactly two of each symbol', () => {
	for (const size of [4, 6]) {
		const { deck } = newPairs(size, () => 0);
		assert.equal(deck.length, size * size);
		assert.equal(new Set(deck).size, (size * size) / 2);
		for (let symbol = 0; symbol < (size * size) / 2; symbol++) {
			assert.equal(deck.filter((value) => value === symbol).length, 2);
		}
	}
});

test('mismatch counts one move and locks further flips until the reveal ends', () => {
	const initial = newPairs(4, () => 0.999);
	const first = flipPair(initial, 0, 1000);
	assert.deepEqual(first.open, [0]);
	assert.equal(first.moves, 0);
	assert.equal(first.startedAt, 1000);
	assert.equal(flipPair(first, 0, 1100), first);
	const mismatch = flipPair(first, 2, 1250);
	assert.deepEqual(mismatch.open, [0, 2]);
	assert.equal(mismatch.moves, 1);
	assert.equal(flipPair(mismatch, 3, 1250 + PairsDelay - 1), mismatch);
	const reset = hideMismatch(mismatch);
	assert.deepEqual(reset.open, []);
	assert.deepEqual(reset.matched, []);
	assert.equal(reset.moves, 1);
	assert.deepEqual(flipPair(reset, 3, 1250 + PairsDelay).open, [3]);
});

test('matches stay visible and the win time stops at the final move', () => {
	let game = newPairs(6, () => 0.999);
	for (let i = 0; i < game.deck.length; i += 2) {
		game = flipPair(game, i, 1000 + i * 100);
		game = flipPair(game, i + 1, 1100 + i * 100);
		assert.equal(flipPair(game, i, 1200 + i * 100), game);
		assert.deepEqual(game.open, []);
	}
	assert.equal(game.matched.length, 36);
	assert.equal(game.moves, 18);
	assert.equal(game.finishedAt, 4500);
	assert.equal(pairsSeconds(game, 50_000), 3);
	assert.equal(hideMismatch(game), game);
});
