import { useState } from 'react';
import type { Translate } from '../model';

const maze = ['S..#...', '##.#.#.', '.......', '.#.#.#.', '...#..G'];
const width = 7;
function solve(depthFirst: boolean) {
	const frontier = [[0]];
	const visited = new Set([0]);
	while (frontier.length) {
		const path = (depthFirst ? frontier.pop() : frontier.shift())!;
		const current = path.at(-1)!;
		if (current === maze.length * width - 1) return path;
		const row = Math.floor(current / width),
			col = current % width;
		for (const [y, x] of [
			[row, col + 1],
			[row + 1, col],
			[row, col - 1],
			[row - 1, col],
		]) {
			const next = y * width + x;
			if (x >= 0 && x < width && maze[y]?.[x] !== undefined && maze[y][x] !== '#' && !visited.has(next)) {
				visited.add(next);
				frontier.push([...path, next]);
			}
		}
	}
	return [];
}

export default function SandboxApp({ t }: { t: Translate }) {
	const [path, setPath] = useState<number[]>([]);
	return (
		<div className="aero-lab">
			<h3>{t('迷宫寻路', 'Maze pathfinding')}</h3>
			<p>
				{t(
					'从 S 到 G，比较深度优先与广度优先找到的路径。',
					'From S to G, compare paths found by depth-first and breadth-first search.'
				)}
			</p>
			<div className="aero-maze" aria-hidden="true">
				{maze
					.join('')
					.split('')
					.map((cell, i) => (
						<span key={i} data-wall={cell === '#'} data-path={path.includes(i)}>
							{cell === 'S' || cell === 'G' ? cell : ''}
						</span>
					))}
			</div>
			<div className="aero-links">
				<button type="button" onClick={() => setPath(solve(false))}>
					BFS
				</button>
				<button type="button" onClick={() => setPath(solve(true))}>
					DFS
				</button>
				<button type="button" onClick={() => setPath([])}>
					{t('重置', 'Reset')}
				</button>
			</div>
			<p role="status">{path.length > 0 && t(`路径：${path.length - 1} 步`, `Path: ${path.length - 1} steps`)}</p>
			<a href="/deep-dives/maze-algorithms/">{t('阅读原始课程专题', 'Read the original course article')}</a>
		</div>
	);
}
