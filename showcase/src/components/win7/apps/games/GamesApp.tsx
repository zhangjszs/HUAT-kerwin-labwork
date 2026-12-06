import { lazy, Suspense, useEffect, useId, useState } from 'react';
import { gameIds, gameLabels, type GameId } from '../../model';
import type { GameProps } from './shared';
import gameStyles from './games.css?inline';

const games = {
	minesweeper: lazy(() => import('./Minesweeper')),
	solitaire: lazy(() => import('./Solitaire')),
	pairs: lazy(() => import('./PurblePairs')),
};

export default function GamesApp({ selection, t, play }: GameProps & { selection?: { game?: GameId } | null }) {
	const [game, setGame] = useState<GameId>(() => selection?.game ?? 'minesweeper');
	const id = useId();
	useEffect(() => {
		if (selection) setGame(selection.game ?? 'minesweeper');
	}, [selection]);
	const Game = games[game];
	return (
		<section className="aero-games" aria-label={t('游戏中心', 'Game Center')}>
			<style>{gameStyles}</style>
			<div className="game-tabs" role="tablist" aria-label={t('选择游戏', 'Choose a game')}>
				{gameIds.map((name, index) => (
					<button
						type="button"
						role="tab"
						key={name}
						id={id + name}
						tabIndex={game === name ? 0 : -1}
						aria-selected={game === name}
						aria-controls={game === name ? id + '-board' : undefined}
						onClick={() => {
							setGame(name);
							if (name !== game) play('click');
						}}
						onKeyDown={(event) => {
							const next =
								event.key === 'Home'
									? gameIds[0]
									: event.key === 'End'
										? gameIds.at(-1)
										: event.key === 'ArrowLeft'
											? gameIds[(index + gameIds.length - 1) % gameIds.length]
											: event.key === 'ArrowRight'
												? gameIds[(index + 1) % gameIds.length]
												: undefined;
							if (next) {
								event.preventDefault();
								setGame(next);
								document.getElementById(id + next)?.focus();
							}
						}}
					>
						{t(...gameLabels[name])}
					</button>
				))}
			</div>
			<div className="game-panel" id={id + '-board'} role="tabpanel" aria-labelledby={id + game} data-game={game}>
				<Suspense fallback={<p role="status">{t('正在加载游戏…', 'Loading game…')}</p>}>
					<Game t={t} play={play} />
				</Suspense>
			</div>
		</section>
	);
}
