import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useBest, useElapsed, type GameProps } from './shared';
import { createMineGame, flagMineCell, openMineCell, type MineLevel } from './minesweeper';
import gameStyles from './minesweeper.css?inline';

function Face({ status }: { status: ReturnType<typeof createMineGame>['status'] }) {
	return (
		<svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true">
			<circle cx="12" cy="12" r="10" fill="#ffdc52" stroke="#896629" />
			{status === 'won' ? (
				<path d="M4.5 8h15v1.4l-1.2 3.7h-4.8L12 10.5l-1.5 2.6H5.7L4.5 9.4Z" fill="#28262a" />
			) : status === 'lost' ? (
				<path d="m7 7 3 4m0-4-3 4m7-4 3 4m0-4-3 4" stroke="#482c24" strokeWidth="1.6" />
			) : (
				<path d="M8.5 8v2m7-2v2" stroke="#482c24" strokeWidth="2" strokeLinecap="round" />
			)}
			<path
				d={status === 'lost' ? 'M8 17q4-6 8 0' : 'M8 14.5q4 5 8 0'}
				stroke="#482c24"
				strokeWidth="1.5"
				strokeLinecap="round"
			/>
		</svg>
	);
}

function Flag() {
	return (
		<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
			<path d="M8 12V3M5 13h6" stroke="#152538" strokeWidth="1.5" strokeLinecap="round" />
			<path d="M8 3 2.5 6.5 8 8Z" fill="#ba241f" stroke="#92201e" />
		</svg>
	);
}

function Mine() {
	return (
		<svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
			<path d="M8 1v14M1 8h14M3 3l10 10M13 3 3 13" stroke="#1b2330" />
			<circle cx="8" cy="8" r="4.75" fill="#1b2330" />
			<circle cx="6.5" cy="6.5" r="1" fill="#fff" />
		</svg>
	);
}

const digits = (value: number) => Math.min(999, value).toString().padStart(3, '0');

export default function Minesweeper({ t, play }: GameProps) {
	const id = useId();
	const [level, setLevel] = useState<MineLevel>('beginner');
	const [game, setGame] = useState(() => createMineGame('beginner'));
	const [flagMode, setFlagMode] = useState(false);
	const [focused, setFocused] = useState(0);
	const [started, setStarted] = useState<number | null>(null);
	const [ended, setEnded] = useState<number | null>(null);
	const seconds = useElapsed(started, ended);
	const [beginner, recordBeginner] = useBest('minesweeper-beginner');
	const [intermediate, recordIntermediate] = useBest('minesweeper-intermediate');
	const best = level === 'beginner' ? beginner : intermediate;
	const refs = useRef<Array<HTMLButtonElement | null>>([]);

	function restart(next: MineLevel = level) {
		setLevel(next);
		setGame(createMineGame(next));
		setFlagMode(false);
		setFocused(0);
		setStarted(null);
		setEnded(null);
		play('click');
	}

	function flag(index: number) {
		const next = flagMineCell(game, index);
		if (next === game) return;
		setGame(next);
		play('click');
	}

	function reveal(index: number) {
		const next = openMineCell(game, index);
		if (next === game) return;
		const now = Date.now();
		if (game.status === 'ready') setStarted(now);
		if (next.status === 'won' || next.status === 'lost') {
			setEnded(now);
			const elapsed = Math.max(0, Math.floor((now - (started ?? now)) / 1000));
			if (next.status === 'won' && (best === null || elapsed < best.seconds)) {
				const record = level === 'beginner' ? recordBeginner : recordIntermediate;
				record({ seconds: elapsed });
			}
		}
		setGame(next);
		play(next.status === 'won' ? 'windowOpen' : next.status === 'lost' ? 'notify' : 'click');
	}

	function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
		const col = index % game.size;
		const row = Math.floor(index / game.size);
		const next =
			event.key === 'ArrowLeft' && col > 0
				? index - 1
				: event.key === 'ArrowRight' && col + 1 < game.size
					? index + 1
					: event.key === 'ArrowUp' && row > 0
						? index - game.size
						: event.key === 'ArrowDown' && row + 1 < game.size
							? index + game.size
							: null;
		if (event.key.toLowerCase() === 'f' && !event.altKey && !event.ctrlKey && !event.metaKey) {
			event.preventDefault();
			flag(index);
		} else if (event.key.startsWith('Arrow')) {
			event.preventDefault();
			if (next !== null) refs.current[next]?.focus();
		}
	}

	const flags = game.cells.filter((cell) => cell.flagged).length;
	const remaining = game.status === 'won' ? 0 : game.mines - flags;
	const status = {
		ready: t('首次翻开安全，周围没有雷。', 'Your first reveal and its neighbors are safe.'),
		playing: t('游戏进行中', 'Game in progress'),
		won: t('排雷成功！', 'You cleared the minefield!'),
		lost: t('踩到地雷了。', 'You hit a mine.'),
	}[game.status];

	return (
		<div className="aero-mines" data-mines-status={game.status}>
			<style>{gameStyles}</style>
			<div className="aero-mines-options">
				<label>
					{t('难度', 'Difficulty')}{' '}
					<select value={level} onChange={(event) => restart(event.currentTarget.value as MineLevel)}>
						<option value="beginner">{t('初级', 'Beginner')} · 9×9</option>
						<option value="intermediate">{t('中级', 'Intermediate')} · 16×16</option>
					</select>
				</label>
				<button
					type="button"
					className="aero-mines-mode"
					aria-pressed={flagMode}
					onClick={() => {
						setFlagMode(!flagMode);
						play('click');
					}}
				>
					<Flag /> {t('插旗模式', 'Flag mode')}
				</button>
			</div>
			<div className="aero-mines-frame" style={{ '--mine-size': game.size } as CSSProperties}>
				<div className="aero-mines-dashboard">
					<span
						className="aero-mines-counter"
						data-counter="mines"
						aria-label={t(`剩余地雷：${remaining}`, `Mines left: ${remaining}`)}
					>
						{digits(remaining)}
					</span>
					<button
						type="button"
						className="aero-mines-face"
						aria-label={t('重新开始', 'Restart game')}
						title={t('重新开始', 'Restart game')}
						onClick={() => restart()}
					>
						<Face status={game.status} />
					</button>
					<span
						className="aero-mines-counter"
						data-counter="time"
						aria-label={t(`用时：${seconds} 秒`, `Time: ${seconds} seconds`)}
					>
						{digits(seconds)}
					</span>
				</div>
				<div
					className="aero-mines-board"
					role="grid"
					aria-label={t('扫雷棋盘', 'Minesweeper board')}
					aria-describedby={id}
				>
					{Array.from({ length: game.size }, (_, row) => (
						<div role="row" className="aero-mines-row" key={row}>
							{Array.from({ length: game.size }, (_, col) => {
								const index = row * game.size + col;
								const cell = game.cells[index];
								const exploded = game.exploded === index;
								const showMine = game.status === 'lost' && cell.mine && !cell.flagged;
								const wrongFlag = game.status === 'lost' && cell.flagged && !cell.mine;
								const showFlag = cell.flagged || (game.status === 'won' && cell.mine);
								const content = showMine
									? t('地雷', 'Mine')
									: wrongFlag
										? t('插旗错误', 'Incorrect flag')
										: showFlag
											? t('已插旗', 'Flagged')
											: cell.open
												? cell.near
													? t(`周围有 ${cell.near} 颗地雷`, `${cell.near} neighboring mines`)
													: t('空白', 'Empty')
												: t('未翻开', 'Covered');
								return (
									<div role="gridcell" key={col}>
										<button
											ref={(node) => {
												refs.current[index] = node;
											}}
											type="button"
											className="aero-mines-cell"
											data-cell={index}
											data-open={cell.open}
											data-flagged={showFlag}
											data-exploded={exploded}
											data-wrong={wrongFlag}
											data-near={cell.open ? cell.near : undefined}
											tabIndex={index === focused ? 0 : -1}
											aria-label={t(
												`第 ${row + 1} 行，第 ${col + 1} 列：${content}`,
												`Row ${row + 1}, column ${col + 1}: ${content}`
											)}
											onFocus={() => setFocused(index)}
											onClick={() => (flagMode ? flag(index) : reveal(index))}
											onContextMenu={(event) => {
												event.preventDefault();
												event.stopPropagation();
												flag(index);
											}}
											onKeyDown={(event) => move(event, index)}
										>
											{showMine ? <Mine /> : showFlag ? <Flag /> : cell.open && cell.near ? cell.near : null}
										</button>
									</div>
								);
							})}
						</div>
					))}
				</div>
			</div>
			<div className="aero-mines-info">
				<span role="status">{status}</span>
				<span>
					{best === null ? t('最佳：暂无', 'Best: not set') : t(`最佳：${best.seconds} 秒`, `Best: ${best.seconds} s`)}
				</span>
			</div>
			<p className="aero-mines-hint" id={id}>
				{t(
					'点击翻开，右键插旗或使用插旗模式。键盘方向键移动，F 插旗。',
					'Click to reveal; right-click or use Flag mode. Arrow keys move; F flags.'
				)}
			</p>
		</div>
	);
}
