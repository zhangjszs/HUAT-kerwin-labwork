export const suits = ['clubs', 'diamonds', 'hearts', 'spades'] as const;
export type Suit = (typeof suits)[number];
export type Card = number;

export type TableauCard = Readonly<{ card: Card; faceUp: boolean }>;
export type Position = Readonly<{
	stock: readonly Card[];
	waste: readonly Card[];
	tableau: readonly (readonly TableauCard[])[];
	foundations: readonly (readonly Card[])[];
}>;

export type Source =
	| Readonly<{ pile: 'waste' }>
	| Readonly<{ pile: 'tableau'; column: number; index: number }>
	| Readonly<{ pile: 'foundation'; column: number }>;

export type Target = Readonly<{ pile: 'tableau'; column: number }> | Readonly<{ pile: 'foundation'; column: number }>;

export function rank(card: Card) {
	return (card % 13) + 1;
}

export function suit(card: Card) {
	return Math.floor(card / 13);
}

export function red(card: Card) {
	return suit(card) === 1 || suit(card) === 2;
}

export function shuffledDeck(random: () => number = Math.random): Card[] {
	const deck = Array.from({ length: 52 }, (_, i) => i);
	for (let i = deck.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[deck[i], deck[j]] = [deck[j], deck[i]];
	}
	return deck;
}

export function deal(deck: readonly Card[]): Position {
	if (
		deck.length !== 52 ||
		new Set(deck).size !== 52 ||
		deck.some((card) => !Number.isInteger(card) || card < 0 || card > 51)
	) {
		throw new RangeError('Expected a complete 52-card deck');
	}
	const tableau: TableauCard[][] = Array.from({ length: 7 }, () => []);
	let next = 0;
	for (let row = 0; row < 7; row++) {
		for (let column = row; column < 7; column++) {
			tableau[column].push({ card: deck[next++], faceUp: row === column });
		}
	}
	return { tableau, stock: deck.slice(next).reverse(), waste: [], foundations: [[], [], [], []] };
}

export function draw(position: Position): Position {
	const { stock, waste } = position;
	if (stock.length) return { ...position, stock: stock.slice(0, -1), waste: [...waste, stock[stock.length - 1]] };
	if (!waste.length) return position;
	return { ...position, stock: [...waste].reverse(), waste: [] };
}

function fitsTableau(card: Card, destination: Card) {
	return red(card) !== red(destination) && rank(card) + 1 === rank(destination);
}

export function sourceCards(position: Position, source: Source): Card[] {
	if (source.pile === 'tableau') {
		const column = position.tableau[source.column];
		if (!column || !Number.isInteger(source.index) || source.index < 0 || source.index >= column.length) return [];
		const run = column.slice(source.index);
		if (run.some(({ faceUp }) => !faceUp) || run.some(({ card }, i) => i > 0 && !fitsTableau(card, run[i - 1].card)))
			return [];
		return run.map(({ card }) => card);
	}
	const last = (source.pile === 'waste' ? position.waste : position.foundations[source.column])?.at(-1);
	return last === undefined ? [] : [last];
}

export function move(position: Position, source: Source, target: Target): Position {
	if (source.pile === target.pile && source.column === target.column) return position;
	const cards = sourceCards(position, source);
	if (!cards.length) return position;
	if (target.pile === 'foundation') {
		const pile = position.foundations[target.column];
		if (!pile || cards.length !== 1 || suit(cards[0]) !== target.column || rank(cards[0]) !== pile.length + 1) {
			return position;
		}
	} else {
		const column = position.tableau[target.column];
		if (!column) return position;
		const bottom = column.at(-1);
		if (bottom ? !bottom.faceUp || !fitsTableau(cards[0], bottom.card) : rank(cards[0]) !== 13) return position;
	}

	let { tableau, foundations, waste } = position;
	if (source.pile === 'tableau') {
		const remainder = tableau[source.column].slice(0, source.index);
		const bottom = remainder.at(-1);
		if (bottom && !bottom.faceUp) remainder[remainder.length - 1] = { ...bottom, faceUp: true };
		tableau = tableau.map((column, i) => (i === source.column ? remainder : column));
	} else if (source.pile === 'foundation') {
		foundations = foundations.map((pile, i) => (i === source.column ? pile.slice(0, -1) : pile));
	} else {
		waste = waste.slice(0, -1);
	}
	if (target.pile === 'foundation') {
		foundations = foundations.map((pile, i) => (i === target.column ? [...pile, cards[0]] : pile));
	} else {
		tableau = tableau.map((column, i) =>
			i === target.column ? [...column, ...cards.map((card) => ({ card, faceUp: true }))] : column
		);
	}
	return { ...position, tableau, foundations, waste };
}

export function autoFoundation(position: Position, source: Source) {
	const cards = sourceCards(position, source);
	return cards.length === 1 ? move(position, source, { pile: 'foundation', column: suit(cards[0]) }) : position;
}

export function won(position: Position) {
	return position.foundations.every((pile) => pile.length === 13);
}
