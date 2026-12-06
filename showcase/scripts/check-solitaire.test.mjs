import assert from 'node:assert/strict';
import test from 'node:test';
import {
	autoFoundation,
	deal,
	draw,
	move,
	rank,
	shuffledDeck,
	sourceCards,
	suit,
	won,
} from '../src/components/win7/apps/games/solitaire.ts';

const identities = Array.from({ length: 52 }, (_, i) => i);
const card = (s, r) => s * 13 + r - 1;
const up = (id) => ({ card: id, faceUp: true });
const down = (id) => ({ card: id, faceUp: false });
const tableau = (column, index) => ({ pile: 'tableau', column, index });
const foundation = (column) => ({ pile: 'foundation', column });
const waste = { pile: 'waste' };
const position = (columns = [], additions = {}) => ({
	stock: [],
	waste: [],
	tableau: Array.from({ length: 7 }, (_, i) => columns[i] ?? []),
	foundations: [[], [], [], []],
	...additions,
});

test('full unique deck, triangular deal, only last card in each column face up', () => {
	const deck = shuffledDeck(() => 0.25);
	assert.equal(new Set(deck).size, 52);
	assert.deepEqual(
		[...deck].sort((a, b) => a - b),
		identities
	);
	const p = deal(deck);
	assert.deepEqual(
		p.tableau.map((col) => col.length),
		[1, 2, 3, 4, 5, 6, 7]
	);
	assert.deepEqual(
		p.tableau.map((col) => col.map((c) => c.faceUp)),
		p.tableau.map((col) => col.map((_, i) => i === col.length - 1))
	);
	assert.equal(p.stock.length, 24);
	assert.equal(p.waste.length, 0);
	assert.equal(p.foundations.flat().length, 0);
	assert.deepEqual(
		[...p.stock, ...p.tableau.flat().map((c) => c.card)].sort((a, b) => a - b),
		identities
	);
	assert.throws(() => deal(identities.slice(1)), RangeError);
	assert.throws(() => deal([...identities.slice(1), 51]), RangeError);
});

test('draw one card then recycle to the original waste order', () => {
	const initial = deal(identities);
	const first = draw(initial);
	assert.deepEqual(first.waste, [28]);
	assert.equal(initial.stock.length, 24);
	const second = draw(first);
	assert.deepEqual(second.waste, [28, 29]);
	let p = second;
	while (p.stock.length) p = draw(p);
	assert.equal(p.waste.length, 24);
	const recycled = draw(p);
	assert.deepEqual(recycled.stock, initial.stock);
	assert.deepEqual(recycled.waste, []);
	assert.deepEqual(draw(recycled).waste, first.waste);
});

test('valid descending alternate-colour run transfer reveals its former parent', () => {
	const blackQ = card(0, 12);
	const redK = card(1, 13);
	const redJ = card(2, 11);
	const covered = card(3, 2);
	const p = position([[down(covered), up(blackQ), up(redJ)], [up(redK)]]);
	assert.deepEqual(sourceCards(p, tableau(0, 0)), []);
	assert.deepEqual(sourceCards(p, tableau(0, 1)), [blackQ, redJ]);
	const next = move(p, tableau(0, 1), tableau(1));
	assert.deepEqual(next.tableau[0], [up(covered)]);
	assert.deepEqual(next.tableau[1], [up(redK), up(blackQ), up(redJ)]);
	assert.equal(p.tableau[0][0].faceUp, false);
	assert.equal(p.tableau[0].length, 3);
});

test('reject same colour, wrong rank, reusing same pile, and non-King empty-column moves', () => {
	const redQ = card(2, 12);
	const redK = card(1, 13);
	const black10 = card(3, 10);
	const p = position([[up(redQ)], [up(redK)], [up(black10)]]);
	for (const destination of [tableau(0), tableau(1), tableau(2), tableau(3)]) {
		assert.equal(move(p, tableau(0, 0), destination), p);
	}
	assert.equal(move(p, tableau(1, 0), tableau(3)).tableau[3][0].card, redK);
	const invalidRun = position([[up(redK), up(redQ)]]);
	assert.deepEqual(sourceCards(invalidRun, tableau(0, 0)), []);
});

test('foundation demands one card of the same suit, sequentially A through K', () => {
	const ace = card(1, 1);
	const two = card(1, 2);
	const three = card(1, 3);
	const p = position([[up(ace)], [up(three)]], { waste: [two] });
	assert.equal(move(p, tableau(0, 0), foundation(2)), p);
	assert.equal(autoFoundation(p, waste), p);
	const withAce = autoFoundation(p, tableau(0, 0));
	assert.deepEqual(withAce.foundations[1], [ace]);
	const withTwo = autoFoundation(withAce, waste);
	assert.deepEqual(withTwo.foundations[1], [ace, two]);
	assert.deepEqual(withTwo.waste, []);
	const withThree = autoFoundation(withTwo, tableau(1, 0));
	assert.deepEqual(withThree.foundations[1], [ace, two, three]);
	const singleOnly = position([[up(card(1, 2)), up(card(0, 1))]], { foundations: [[], [ace], [], []] });
	assert.equal(move(singleOnly, tableau(0, 0), foundation(1)), singleOnly);
	assert.equal(autoFoundation(singleOnly, tableau(0, 0)), singleOnly);
});

test('win requires every foundation to contain all 13 cards', () => {
	const all = [0, 1, 2, 3].map((s) => identities.filter((id) => suit(id) === s));
	const spadesKing = all[3].pop();
	const p = position([], { foundations: all, waste: [spadesKing] });
	assert.equal(rank(spadesKing), 13);
	assert.equal(won(p), false);
	assert.equal(won(autoFoundation(p, waste)), true);
});
