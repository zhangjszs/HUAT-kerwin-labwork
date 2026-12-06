import { useRef, useState, type KeyboardEvent } from 'react';
import {
	autoFoundation,
	deal,
	draw,
	move,
	rank,
	red,
	shuffledDeck,
	sourceCards,
	suit,
	won,
	type Card,
	type Position,
	type Source,
	type Target,
} from './solitaire';
import { useBest, useElapsed, type GameProps } from './shared';
import gameStyles from './solitaire.css?inline';

const symbols = ['♣', '♦', '♥', '♠'];
const rankLabels = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function formatTime(seconds: number) {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function Face({ card }: { card: Card }) {
	return (
		<>
			<span className="sol-rank">{rankLabels[rank(card) - 1]}</span>
			<span className="sol-suit">{symbols[suit(card)]}</span>
		</>
	);
}

export default function Solitaire({ t, play }: GameProps) {
	const [position, setPosition] = useState(() => deal(shuffledDeck()));
	const [history, setHistory] = useState<Position[]>([]);
	const [moves, setMoves] = useState(0);
	const [source, setSource] = useState<Source | null>(null);
	const [startedAt, setStartedAt] = useState<number | null>(null);
	const [endedAt, setEndedAt] = useState<number | null>(null);
	const [message, setMessage] = useState('');
	const board = useRef<HTMLDivElement>(null);
	const isWon = won(position);
	const seconds = useElapsed(startedAt, endedAt);
	const [best, saveBest] = useBest('solitaire');
	const selectedCards = source ? sourceCards(position, source) : [];
	const suitNames = [t('梅花', 'Clubs'), t('方块', 'Diamonds'), t('红桃', 'Hearts'), t('黑桃', 'Spades')];
	const positionLabel = (column: number) => t(`第 ${column + 1} 列`, `Column ${column + 1}`);
	const cardLabel = (card: Card) => `${suitNames[suit(card)]} ${rankLabels[rank(card) - 1]}`;

	function record(next: Position, playedCard?: Card) {
		if (next === position) return false;
		setPosition(next);
		setMoves((count) => count + 1);
		setHistory((previous) => [...previous.slice(-499), position]);
		const now = Date.now();
		if (startedAt === null) setStartedAt(now);
		if (won(next)) {
			setEndedAt(now);
			saveBest({ seconds: Math.floor((now - (startedAt ?? now)) / 1000) });
		}
		setMessage('');
		setSource(null);
		play(won(next) ? 'windowOpen' : 'click');
		if (playedCard !== undefined) {
			requestAnimationFrame(() => {
				board.current?.querySelector<HTMLButtonElement>(`[data-sol-card="${playedCard}"]`)?.focus();
			});
		}
		return true;
	}

	function restore() {
		if (!history.length) return;
		setPosition(history[history.length - 1]);
		setMoves((count) => Math.max(0, count - 1));
		if (endedAt !== null) {
			if (startedAt !== null) setStartedAt(startedAt + Date.now() - endedAt);
			setEndedAt(null);
		}
		setHistory((previous) => previous.slice(0, -1));
		setSource(null);
		setMessage('');
		play('click');
	}

	function restart() {
		setPosition(deal(shuffledDeck()));
		setMoves(0);
		setHistory([]);
		setSource(null);
		setStartedAt(null);
		setEndedAt(null);
		setMessage('');
		play('click');
	}

	function turn() {
		record(draw(position));
	}

	function tryMove(from: Source, to: Target) {
		return record(move(position, from, to), sourceCards(position, from)[0]);
	}

	function selectOrMove(nextSource: Source, nextTarget?: Target) {
		if (isWon) return;
		const cards = sourceCards(position, nextSource);
		if (source && nextTarget && tryMove(source, nextTarget)) return;
		if (!cards.length) return;
		const isSelected = cards[0] === selectedCards[0];
		setSource(isSelected ? null : nextSource);
		setMessage('');
	}

	function selectTarget(target: Target) {
		if (source && !tryMove(source, target)) setMessage('illegal');
	}

	function sendHome(from: Source) {
		if (isWon || !record(autoFoundation(position, from), sourceCards(position, from)[0])) setMessage('illegal');
	}

	function onKeys(event: KeyboardEvent<HTMLDivElement>) {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
			event.preventDefault();
			restore();
		} else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === 'f' && source) {
			event.preventDefault();
			sendHome(source);
		} else if (event.key === 'Escape' && source) {
			event.stopPropagation();
			setSource(null);
			setMessage('');
		}
	}

	const waste = position.waste.at(-1);
	const cardControl = (card: Card, from: Source, label: string, target?: Target) => (
		<button
			type="button"
			className="sol-card"
			data-sol-card={card}
			data-red={red(card)}
			aria-label={label}
			aria-pressed={selectedCards.includes(card)}
			onClick={() => selectOrMove(from, target)}
			onDoubleClick={() => sendHome(from)}
		>
			<Face card={card} />
		</button>
	);

	return (
		<div className="sol-game" ref={board} onKeyDown={onKeys} data-sol-board>
			<style>{gameStyles}</style>
			<div className="sol-toolbar game-tools">
				<button type="button" onClick={restart}>
					{t('新游戏', 'New game')}
				</button>
				<button type="button" onClick={restore} disabled={!history.length}>
					{t('撤销', 'Undo')}
				</button>
				<button type="button" onClick={() => source && sendHome(source)} disabled={!source || isWon}>
					{t('送到基础牌堆', 'Send to foundation')}
				</button>
				<span data-sol-moves>
					{t('步数', 'Moves')}: {moves}
				</span>
				<span>
					{t('用时', 'Time')}: {formatTime(seconds)}
				</span>
				<span>
					{t('最佳', 'Best')}: {best === null ? '—' : formatTime(best.seconds)}
				</span>
			</div>
			<p className="sol-help">
				{t(
					'先选牌，再选目标列或基础牌堆。双击单张牌或选中后按 F 可送入基础牌堆；空列只能放 K。',
					'Select cards, then a column or foundation. Double-click a single card or select it and press F to send it home. Only kings fill empty columns.'
				)}
			</p>
			<div className="sol-table" data-won={isWon}>
				<div className="sol-top">
					<button
						type="button"
						className={`sol-card ${position.stock.length ? 'sol-back' : 'sol-empty'}`}
						onClick={turn}
						data-sol-stock
						aria-label={
							position.stock.length
								? t(`翻开一张牌，剩余 ${position.stock.length} 张`, `Draw one card, ${position.stock.length} left`)
								: t('回收翻牌', 'Recycle waste')
						}
						disabled={isWon || (!position.stock.length && !position.waste.length)}
					>
						<span aria-hidden="true">{position.stock.length ? position.stock.length : '↻'}</span>
					</button>
					<div className="sol-waste" data-sol-waste aria-label={t('翻牌区', 'Waste pile')}>
						{waste === undefined ? (
							<span className="sol-card sol-empty" aria-hidden="true">
								—
							</span>
						) : (
							cardControl(waste, { pile: 'waste' }, t(`翻牌：${cardLabel(waste)}`, `Waste: ${cardLabel(waste)}`))
						)}
					</div>
					<span aria-hidden="true" />
					{position.foundations.map((pile, index) => {
						const card = pile.at(-1);
						const target = { pile: 'foundation', column: index } as const;
						const name = t(`${suitNames[index]}基础牌堆`, `${suitNames[index]} foundation`);
						return (
							<div className="sol-foundation" data-sol-foundation={index} key={index}>
								{card === undefined ? (
									<button
										className="sol-card sol-empty"
										type="button"
										aria-label={name}
										onClick={() => selectTarget(target)}
									>
										<span aria-hidden="true">{symbols[index]}</span>
									</button>
								) : (
									cardControl(card, target, `${name}: ${cardLabel(card)}`, target)
								)}
							</div>
						);
					})}
				</div>
				<div className="sol-columns">
					{position.tableau.map((column, index) => {
						const target = { pile: 'tableau', column: index } as const;
						return (
							<div className="sol-column" data-sol-column={index} key={index} aria-label={positionLabel(index)}>
								{column.length === 0 ? (
									<button
										type="button"
										className="sol-card sol-empty"
										onClick={() => selectTarget(target)}
										aria-label={t(`空的第 ${index + 1} 列`, `Empty column ${index + 1}`)}
									>
										K
									</button>
								) : (
									column.map(({ card, faceUp }, cardIndex) => (
										<div className="sol-card-row" key={card} data-face-up={faceUp}>
											{faceUp ? (
												cardControl(
													card,
													{ ...target, index: cardIndex },
													`${positionLabel(index)}: ${cardLabel(card)}`,
													target
												)
											) : (
												<span className="sol-card sol-back" aria-label={t('盖牌', 'Face-down card')} role="img" />
											)}
										</div>
									))
								)}
							</div>
						);
					})}
				</div>
			</div>
			<p className="sol-status" role="status">
				{isWon
					? t('恭喜，四种花色全部归位！', 'You win! All four suits are complete.')
					: message === 'illegal'
						? t('这里不能放这张牌。', 'That card cannot go there.')
						: selectedCards.length
							? t(
									`已选 ${selectedCards.length} 张牌：${cardLabel(selectedCards[0])}`,
									`${selectedCards.length} selected: ${cardLabel(selectedCards[0])}`
								)
							: ''}
			</p>
		</div>
	);
}
