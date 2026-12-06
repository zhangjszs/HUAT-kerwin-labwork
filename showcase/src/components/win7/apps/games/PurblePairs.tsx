import { useEffect, useRef, useState } from 'react';
import { useBest, useElapsed, type GameProps } from './shared';
import { flipPair, hideMismatch, newPairs, PairsDelay, pairsSeconds, type PairsSize } from './pairs';
import gameStyles from './pairs.css?inline';

const symbols = [
	['星星', 'Star', '#bd5519', 'M16 3l4 8 9 1-6.5 6.5L24 28l-8-4.5L8 28l1.5-9.5L3 12l9-1z'],
	['月亮', 'Moon', '#7045a6', 'M23 5A11 11 0 1 0 28 22 12 12 0 0 1 23 5z'],
	['心形', 'Heart', '#ae3150', 'M16 27 5 16C-1 8 10 2 16 10 22 2 33 8 27 16z'],
	['钻石', 'Diamond', '#1765a3', 'M16 3 28 16 16 29 4 16z'],
	['雨伞', 'Umbrella', '#139366', 'M5 17a11 11 0 0 1 22 0z M16 17v8c0 5 6 5 6 1'],
	[
		'音符',
		'Music note',
		'#aa347d',
		'M14 24V8l12-3v13 M14 9l12-3v4l-12 3 M14 24c0 4-8 6-8 2 0-3 8-5 8-2z M26 18c0 4-8 6-8 2 0-3 8-5 8-2z',
	],
	['叶子', 'Leaf', '#3b8072', 'M27 5C17 5 6 7 6 17c0 8 11 9 16 2 3-4 3-8 5-14z M6 27 20 13'],
	[
		'太阳',
		'Sun',
		'#b36a02',
		'M16 10a6 6 0 1 0 .01 0z M16 3v3m0 20v3M3 16h3m20 0h3M7 7l3 3m12 12 3 3M7 25l3-3m12-12 3-3',
	],
	['云朵', 'Cloud', '#256a98', 'M9 24a6 6 0 0 1-1-12 8 8 0 0 1 15 1 6 6 0 0 1 0 11z'],
	['灯泡', 'Light bulb', '#a86b05', 'M13 23c0-4-6-6-6-12a9 9 0 0 1 18 0c0 6-6 8-6 12z M12 26h8m-7 3h6'],
	['蝴蝶结', 'Bow', '#b34558', 'M16 15c-5-8-12-9-12-3s6 7 12 3c5-8 12-9 12-3s-6 7-12 3z M16 15l-5 12m5-12 5 12'],
	[
		'火箭',
		'Rocket',
		'#2966ac',
		'M17 21 11 15C15 8 21 4 27 4c0 6-4 12-10 17z M11 15H7l-3 5 8 1m5 0v4l-5 3-1-8 M20 12h1 M6 24l-2 4',
	],
	['铃铛', 'Bell', '#98611f', 'M6 23c5-4 3-8 5-13a5 5 0 0 1 10 0c2 5 0 9 5 13z M14 27a2 2 0 0 0 4 0'],
	['钥匙', 'Key', '#8c511f', 'M11 5a6 6 0 1 0 4 11l9 9 4-4-3-3-2 2-5-6a6 6 0 0 0-7-9z M9 10h1'],
	[
		'船锚',
		'Anchor',
		'#3b59a8',
		'M16 4a3 3 0 1 0 .01 0z M16 10v17M11 15h10M5 19c0 6 5 9 11 9s11-3 11-9m-22 0 5 2m17-2-5 2',
	],
	['相机', 'Camera', '#72529a', 'M4 10h6l2-4h8l2 4h6v16H4z M16 13a5 5 0 1 0 .01 0z'],
	[
		'雪花',
		'Snowflake',
		'#247f95',
		'M16 3v26m-11-7 22-12M5 10l22 12M12 5l4 4 4-4m-8 22 4-4 4 4M5 16l4-4-1-5m19 9-4 4 1 5M8 25l1-5-4-4m19-9-1 5 4 4',
	],
	['蜗牛', 'Snail', '#9a475c', 'M4 24h20a4 4 0 0 0 4-4v-4m-1 0 2-4m-4 4-2-4M6 24a9 9 0 1 1 18 0M11 22a4 4 0 1 1 8 0'],
] as const;

export default function PurblePairs({ t, play }: GameProps) {
	const [game, setGame] = useState(() => newPairs(4));
	const gameRef = useRef(game);
	const [best4, save4] = useBest('purble-pairs-4');
	const [best6, save6] = useBest('purble-pairs-6');
	const time = useElapsed(game.startedAt, game.finishedAt);
	const [focusIndex, setFocusIndex] = useState(0);
	const cards = useRef<Array<HTMLButtonElement | null>>([]);
	const best = game.size === 4 ? best4 : best6;

	useEffect(() => {
		if (game.open.length !== 2) return;
		const mismatch = game;
		const timer = window.setTimeout(() => {
			if (gameRef.current !== mismatch) return;
			const next = hideMismatch(mismatch);
			gameRef.current = next;
			setGame(next);
		}, PairsDelay);
		return () => window.clearTimeout(timer);
	}, [game]);

	function restart(size: PairsSize) {
		const next = newPairs(size);
		gameRef.current = next;
		setGame(next);
		setFocusIndex(0);
		play('click');
	}

	function flip(index: number) {
		const old = gameRef.current;
		const now = Date.now();
		const next = flipPair(old, index, now);
		if (next === old) return;
		gameRef.current = next;
		setGame(next);
		if (next.finishedAt !== null) {
			(next.size === 4 ? save4 : save6)({ moves: next.moves, seconds: pairsSeconds(next, now) });
			play('windowOpen');
		} else {
			play(next.matched.length > old.matched.length ? 'notify' : 'click');
		}
	}

	return (
		<div className="aero-pairs">
			<style>{gameStyles}</style>
			<div className="aero-pairs-top">
				<div className="aero-pairs-controls">
					{([4, 6] as const).map((size) => (
						<button
							type="button"
							key={size}
							data-pairs-size={size}
							aria-pressed={game.size === size}
							onClick={() => size !== game.size && restart(size)}
						>
							{size}×{size}
						</button>
					))}
					<button type="button" data-pairs-restart onClick={() => restart(game.size)}>
						{t('重新开始', 'New game')}
					</button>
				</div>
				<p>{t('翻开两张牌，找出相同图案。', 'Flip two cards and find matching symbols.')}</p>
			</div>
			<dl className="aero-pairs-metrics">
				<div>
					<dt>{t('步数', 'Moves')}</dt>
					<dd data-pairs-moves>{game.moves}</dd>
				</div>
				<div>
					<dt>{t('耗时', 'Time')}</dt>
					<dd data-pairs-time>{t(`${time} 秒`, `${time}s`)}</dd>
				</div>
				<div>
					<dt>{t('最佳（步数优先）', 'Best (moves first)')}</dt>
					<dd data-pairs-best>
						{best?.moves !== undefined
							? t(`${best.moves} 步 / ${best.seconds} 秒`, `${best.moves} / ${best.seconds}s`)
							: '—'}
					</dd>
				</div>
			</dl>
			<div
				className="aero-pairs-board"
				role="group"
				aria-label={t(`${game.size} × ${game.size} 翻牌区`, `${game.size} × ${game.size} card board`)}
				data-size={game.size}
				data-pairs-board
				aria-busy={game.open.length === 2}
			>
				{game.deck.map((symbolIndex, index) => {
					const [zh, en, color, path] = symbols[symbolIndex];
					const matched = game.matched.includes(index);
					const open = game.open.includes(index);
					const face = matched || open;
					const symbol = t(zh, en);
					const label = matched
						? t(`第 ${index + 1} 张：${symbol}，已配对`, `Card ${index + 1}: ${symbol}, matched`)
						: open
							? t(`第 ${index + 1} 张：${symbol}`, `Card ${index + 1}: ${symbol}`)
							: t(`翻开第 ${index + 1} 张牌`, `Flip card ${index + 1}`);
					return (
						<button
							className="aero-pairs-card"
							key={index}
							type="button"
							data-card-index={index}
							data-card-state={matched ? 'matched' : open ? 'open' : 'hidden'}
							aria-label={label}
							aria-disabled={matched || open || game.open.length === 2 || game.finishedAt !== null}
							tabIndex={index === focusIndex ? 0 : -1}
							ref={(node) => {
								cards.current[index] = node;
							}}
							onFocus={() => setFocusIndex(index)}
							onClick={() => flip(index)}
							onKeyDown={(event) => {
								const step =
									event.key === 'ArrowLeft'
										? -1
										: event.key === 'ArrowRight'
											? 1
											: event.key === 'ArrowUp'
												? -game.size
												: event.key === 'ArrowDown'
													? game.size
													: 0;
								if (!step || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
								event.preventDefault();
								event.stopPropagation();
								const next = (index + step + game.deck.length) % game.deck.length;
								cards.current[next]?.focus();
							}}
						>
							{face ? (
								<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
									<path
										d={path}
										fill="none"
										stroke={color}
										strokeWidth={2.4}
										strokeLinecap="round"
										strokeLinejoin="round"
									/>
								</svg>
							) : (
								<span aria-hidden="true">?</span>
							)}
						</button>
					);
				})}
			</div>
			<p className="aero-pairs-status" role="status">
				{game.finishedAt !== null
					? t('全部配对完成！', 'All pairs matched!')
					: game.open.length === 2
						? t('没有配对，稍后盖回。', 'No match. Cards will turn back over.')
						: t(
								`已配对 ${game.matched.length / 2} / ${game.deck.length / 2}`,
								`Pairs matched: ${game.matched.length / 2} / ${game.deck.length / 2}`
							)}
			</p>
		</div>
	);
}
