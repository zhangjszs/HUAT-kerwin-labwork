import type { LabworkManifest } from '../../lib/labwork-manifest';
import { defaultWalls, mazeSize, mazeWidth, solveMaze, type Search } from '../win7/apps/sandbox/algorithms';

type App = 'explorer' | 'reader' | 'sandbox' | 'system';
type Tool = App | 'homepage' | 'source';
type Read = { type: 'read'; url: string; title: string };
type External = { type: 'external'; url: string };
type Hit = { x: number; y: number; w: number; h: number; run: () => Read | External | void };
type State = { lang: 'zh' | 'en'; wallpaper: 'harmony' | 'bliss' };

const WIDTH = 1024;
const HEIGHT = 768;
const tools: Tool[] = ['explorer', 'reader', 'sandbox', 'system', 'homepage', 'source'];
const copy: Record<Tool, [zh: string, en: string]> = {
	explorer: ['课程实验', 'Course archive'],
	reader: ['深入解析', 'Deep dives'],
	sandbox: ['实验箱', 'Sandbox'],
	system: ['系统属性', 'System'],
	homepage: ['Ubuntu 工作站', 'Ubuntu workstation'],
	source: ['GitHub 源码', 'GitHub source'],
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function createCanvasOs(manifest: LabworkManifest, canvas: HTMLCanvasElement) {
	canvas.width = WIDTH;
	canvas.height = HEIGHT;
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) throw new Error('Unable to initialize the CRT desktop bitmap');
	const g = ctx;
	const hits: Hit[] = [];
	const techs = [...new Set(manifest.projects.flatMap((project) => project.tech))];
	const filters = ['', ...techs];
	let active: App | null = 'explorer';
	let lastApp: App = 'explorer';
	let max = false;
	let startOpen = false;
	let filter = 0;
	let offset = 0;
	let scrollMax = 0;
	let pointer: { x: number; y: number } | null = null;
	let walls = new Set(defaultWalls);
	let solved: ReturnType<typeof solveMaze> | undefined;
	let method: Search = 'A*';
	let language: State['lang'] = 'zh';

	function tr(zh: string, en: string) {
		return language === 'zh' ? zh : en;
	}
	function title(tool: Tool) {
		return copy[tool][language === 'zh' ? 0 : 1];
	}
	function path(x: number, y: number, w: number, h: number, r: number) {
		g.beginPath();
		g.roundRect(x, y, w, h, r);
	}
	function box(x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = 0, border?: string) {
		path(x, y, w, h, r);
		g.fillStyle = fill;
		g.fill();
		if (border) {
			g.strokeStyle = border;
			g.stroke();
		}
	}
	function gradient(x: number, y: number, endX: number, endY: number, ...colors: string[]) {
		const paint = g.createLinearGradient(x, y, endX, endY);
		colors.forEach((color, index) => paint.addColorStop(index / (colors.length - 1), color));
		return paint;
	}
	function text(value: string, x: number, y: number, size = 19, color = '#153855', weight = 400, maxWidth?: number) {
		g.font = `${weight} ${size}px "Segoe UI", "Noto Sans CJK SC", Arial, sans-serif`;
		g.fillStyle = color;
		g.textBaseline = 'middle';
		if (maxWidth && g.measureText(value).width > maxWidth) {
			const chars = [...value];
			while (chars.length && g.measureText(chars.join('') + '…').width > maxWidth) chars.pop();
			value = chars.join('') + '…';
		}
		g.fillText(value, x, y);
	}
	function hit(x: number, y: number, w: number, h: number, run: Hit['run']) {
		hits.push({ x, y, w, h, run });
	}
	function inside(x: number, y: number, w: number, h: number, point = pointer) {
		return point !== null && point.x >= x && point.x < x + w && point.y >= y && point.y < y + h;
	}
	function button(x: number, y: number, w: number, h: number, label: string, run: Hit['run'], selected = false) {
		box(
			x,
			y,
			w,
			h,
			gradient(x, y, x, y + h, '#fff', inside(x, y, w, h) || selected ? '#a8dafa' : '#d9eaf7'),
			5,
			selected ? '#398fce' : '#7398b2'
		);
		text(label, x + 10, y + h / 2, 16, '#123c5d', selected ? 650 : 400, w - 18);
		hit(x, y, w, h, run);
	}
	function wallpaper(bliss: boolean) {
		if (bliss) {
			g.fillStyle = gradient(0, 0, 0, HEIGHT, '#075db4', '#438ed6', '#d6ecfb');
			g.fillRect(0, 0, WIDTH, HEIGHT);
			for (const [x, y, w, h] of [
				[97, 165, 105, 22],
				[201, 122, 138, 25],
				[720, 159, 154, 22],
				[856, 105, 63, 17],
			]) {
				g.fillStyle = '#eaf6fcac';
				g.beginPath();
				g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
				g.fill();
			}
			g.beginPath();
			g.moveTo(0, 480);
			g.bezierCurveTo(420, 310, 610, 630, WIDTH, 438);
			g.lineTo(WIDTH, HEIGHT);
			g.lineTo(0, HEIGHT);
			g.fillStyle = gradient(0, 410, 0, HEIGHT, '#97c739', '#227830');
			g.fill();
			return;
		}
		g.fillStyle = gradient(0, 80, WIDTH, HEIGHT, '#032579', '#0765b7', '#0098c4', '#022d77');
		g.fillRect(0, 0, WIDTH, HEIGHT);
		for (let i = 0; i < 7; i++) {
			g.beginPath();
			g.moveTo(-80, 614 + i * 17);
			g.bezierCurveTo(245, 735 - i * 26, 590, 190 + i * 25, 1150, 170 + i * 27);
			g.strokeStyle = '#9ff2ff38';
			g.lineWidth = i < 2 ? 9 : 2;
			g.stroke();
		}
		g.lineWidth = 1;
		const glow = g.createRadialGradient(745, 321, 0, 745, 321, 290);
		glow.addColorStop(0, '#b9f9ff72');
		glow.addColorStop(1, '#4fc9fc00');
		g.fillStyle = glow;
		g.fillRect(320, 0, 704, 640);
	}
	function icon(tool: Tool, x: number, y: number, size = 36) {
		g.save();
		g.translate(x, y);
		g.scale(size / 48, size / 48);
		if (tool === 'explorer') {
			box(3, 4, 42, 30, '#253d51', 5, '#afccdc');
			box(8, 8, 32, 20, gradient(8, 8, 38, 29, '#d4f9ff', '#4ac4ed', '#1573b5'), 2);
			box(20, 34, 8, 6, '#728a9a', 2);
			box(14, 40, 20, 4, '#b8d0df', 2);
		} else if (tool === 'reader') {
			box(3, 9, 22, 24, '#edaa36', 4);
			box(4, 15, 40, 28, gradient(4, 15, 4, 44, '#fff5a0', '#e5a637'), 4, '#a57124');
			box(12, 11, 20, 20, '#f8fcff', 2, '#a0a7ac');
			box(8, 26, 38, 15, '#f9c857', 3, '#aa7825');
		} else if (tool === 'sandbox') {
			box(5, 7, 38, 35, gradient(5, 7, 5, 42, '#beedfe', '#4089be'), 4, '#d1eefb');
			for (let i = 0; i < 9; i++)
				box(11 + (i % 3) * 9, 12 + Math.floor(i / 3) * 9, 8, 8, [1, 5, 6].includes(i) ? '#214864' : '#e7f7fd', 1);
		} else if (tool === 'system') {
			box(8, 4, 33, 36, gradient(8, 4, 41, 40, '#f3faff', '#8fc0e6'), 4, '#d4efff');
			for (let i = 0; i < 4; i++) box(14, 13 + i * 6, 21, 2, '#355c77', 1);
		} else if (tool === 'homepage') {
			box(4, 4, 40, 40, gradient(5, 5, 45, 45, '#c3f7ff', '#098bc6', '#00417b'), 20, '#c9faff');
			g.beginPath();
			g.ellipse(24, 24, 9, 19, 0, 0, Math.PI * 2);
			g.strokeStyle = '#c5f7ff';
			g.stroke();
			box(6, 23, 36, 2, '#c5f7ff', 1);
		} else {
			box(5, 7, 38, 33, '#102a45', 4, '#a8cadf');
			text('>_', 9, 24, 21, '#b6edff', 650);
		}
		g.restore();
	}
	function launch(tool: Tool): External | undefined {
		startOpen = false;
		if (tool === 'homepage' || tool === 'source') return { type: 'external', url: manifest[tool] };
		if (active !== tool) {
			offset = 0;
			max = false;
		}
		active = lastApp = tool;
	}
	function taskbar() {
		const y = 710;
		box(0, y, WIDTH, HEIGHT - y, gradient(0, y, 0, HEIGHT, '#244970', '#163351', '#091f39'), 0, '#b5d1e9');
		box(13, 717, 43, 43, gradient(13, 717, 56, 760, '#c8f6ff', '#51a9f2', '#10447c'), 22, '#e4f7ff');
		const logo = ['#f28b49', '#b3d956', '#58c7ed', '#ffdb62'];
		logo.forEach((color, i) => box(25 + (i % 2) * 8, 730 + Math.floor(i / 2) * 8, 7, 7, color, 1));
		hit(10, 716, 52, 46, () => {
			startOpen = !startOpen;
		});
		const running = active ?? lastApp;
		button(
			67,
			720,
			186,
			38,
			title(running),
			() => {
				if (active) {
					lastApp = active;
					active = null;
				} else launch(lastApp);
			},
			Boolean(active)
		);
		const now = new Date();
		const day = (n: number) => String(n).padStart(2, '0');
		text(`${day(now.getHours())}:${day(now.getMinutes())}`, 936, 727, 19, '#fff', 600);
		text(`${now.getFullYear()}/${day(now.getMonth() + 1)}/${day(now.getDate())}`, 906, 749, 15, '#d6eeff');
	}
	function desktop() {
		for (const [i, tool] of tools.entries()) {
			const y = 28 + 104 * i;
			if (inside(16, y, 110, 94)) box(16, y, 110, 94, '#c4f2ff3b', 5, '#b5e4ffaa');
			icon(tool, 43, y + 6, 49);
			g.shadowColor = '#03132b';
			g.shadowBlur = 5;
			text(title(tool), 22, y + 71, 15, '#fff', 650, 106);
			g.shadowBlur = 0;
			hit(16, y, 110, 94, () => launch(tool));
		}
	}
	function startMenu() {
		if (!startOpen) return;
		const x = 14,
			y = 354,
			w = 310,
			h = 348;
		box(x, y, w, h, gradient(x, y, x, y + h, '#d9f4ff', '#8ebee6'), 9, '#d4eeff');
		text('HUAT-PC042 · Kerwin', x + 18, y + 26, 20, '#153450', 700);
		tools.forEach((tool, i) => {
			const top = y + 53 + i * 47;
			button(x + 14, top, w - 28, 41, title(tool), () => launch(tool));
			icon(tool, x + w - 55, top + 6, 28);
		});
	}
	function archive(app: 'explorer' | 'reader', x: number, y: number, w: number, h: number) {
		const project = app === 'explorer';
		const tech = filters[filter];
		const list = project ? manifest.projects.filter((p) => !tech || p.tech.includes(tech)) : manifest.articles;
		const rowHeight = 62;
		const top = y + 60;
		const visible = Math.max(1, Math.floor((h - 65) / rowHeight));
		scrollMax = Math.max(0, list.length - visible);
		offset = clamp(offset, 0, scrollMax);
		text(tr(`${list.length} 条档案`, `${list.length} records`), x + 12, y + 28, 18, '#24547a', 600);
		if (project) {
			button(x + 150, y + 12, 36, 32, '‹', () => {
				filter = (filter + filters.length - 1) % filters.length;
				offset = 0;
			});
			text(tech || tr('全部技术栈', 'All technologies'), x + 195, y + 28, 16, '#295473', 500, w - 280);
			button(x + w - 104, y + 12, 36, 32, '›', () => {
				filter = (filter + 1) % filters.length;
				offset = 0;
			});
		}
		button(x + w - 62, y + 12, 24, 32, '↑', () => {
			offset = Math.max(0, offset - 1);
		});
		button(x + w - 34, y + 12, 24, 32, '↓', () => {
			offset = Math.min(scrollMax, offset + 1);
		});
		for (const [i, item] of list.slice(offset, offset + visible).entries()) {
			const row = top + i * rowHeight;
			box(
				x + 11,
				row,
				w - 22,
				rowHeight - 5,
				inside(x + 11, row, w - 22, rowHeight - 5) ? '#dfedfa' : '#f5faff',
				4,
				'#c0d9ea'
			);
			text(item.title, x + 25, row + 17, 20, '#134d79', 650, w - 58);
			text(item.description[language], x + 25, row + 40, 15, '#405a6d', 400, w - 58);
			hit(x + 11, row, w - 22, rowHeight - 5, () => ({ type: 'read', url: item.url, title: item.title }));
		}
	}
	function maze(x: number, y: number, w: number) {
		text(tr('点击格子切换墙壁，试试从 S 到 G。', 'Toggle walls, then find a route from S to G.'), x + 17, y + 24, 18);
		const size = 46;
		for (let i = 0; i < mazeSize; i++) {
			const left = x + 18 + (i % mazeWidth) * size,
				top = y + 48 + Math.floor(i / mazeWidth) * size;
			const end = i === 0 || i === mazeSize - 1;
			const color = end
				? '#daecae'
				: walls.has(i)
					? '#31495d'
					: solved?.path.includes(i)
						? '#79c3ee'
						: solved?.explored.has(i)
							? '#dac9f4'
							: inside(left, top, size, size)
								? '#daebf7'
								: '#f4f9fd';
			box(left, top, size - 3, size - 3, color, 3, '#92b1c8');
			if (end) text(i === 0 ? 'S' : 'G', left + 14, top + 22, 21, '#2e4a28', 650);
			else
				hit(left, top, size - 3, size - 3, () => {
					if (!walls.delete(i)) walls.add(i);
					solved = undefined;
				});
		}
		for (const [i, m] of (['BFS', 'DFS', 'A*'] as const).entries())
			button(
				x + 18 + i * 65,
				y + 286,
				60,
				36,
				m,
				() => {
					method = m;
					solved = solveMaze(walls, m);
				},
				method === m
			);
		button(x + 220, y + 286, 121, 36, tr('清空墙壁', 'Clear walls'), () => {
			walls.clear();
			solved = undefined;
		});
		button(x + 348, y + 286, 121, 36, tr('恢复默认', 'Restore'), () => {
			walls = new Set(defaultWalls);
			solved = undefined;
		});
		if (solved)
			text(
				solved.path.length
					? tr(
							`路径 ${solved.path.length - 1} 步 · 探索 ${solved.explored.size} 格`,
							`${solved.path.length - 1} steps · ${solved.explored.size} explored`
						)
					: tr(`无路径 · 探索 ${solved.explored.size} 格`, `No route · ${solved.explored.size} explored`),
				x + 18,
				y + 351,
				19,
				'#265477',
				600,
				w - 40
			);
		button(x + 18, y + 380, 250, 37, tr('阅读全文 ↗', 'Read the maze article ↗'), () => ({
			type: 'read',
			url: '/deep-dives/maze-algorithms/',
			title: tr('迷宫寻路', 'Maze pathfinding'),
		}));
	}
	function system(x: number, y: number, w: number) {
		icon('system', x + 19, y + 25, 76);
		text('HUAT LabOS (Aero Edition)', x + 113, y + 46, 28, '#174879', 650, w - 135);
		text('HUAT-PC042 · Kerwin', x + 113, y + 83, 20, '#417691');
		const lines = [
			['Astro 7 · React 19 · Three.js (Procedural CRT)'],
			[
				tr(
					`${manifest.projects.length} 个课程项目 · ${manifest.articles.length} 篇深入解析`,
					`${manifest.projects.length} projects · ${manifest.articles.length} deep dives`
				),
			],
		].flat();
		lines.forEach((line, i) => text(line, x + 25, y + 145 + i * 42, 22, '#24455f', 500, w - 50));
		button(x + 24, y + 271, 334, 39, tr('切换到现代 Ubuntu 工作站 ↗', 'Modern Ubuntu workstation ↗'), () =>
			launch('homepage')
		);
		button(x + 24, y + 320, 230, 39, tr('阅读关于我 ↗', 'Read about Kerwin ↗'), () => ({
			type: 'read',
			url: manifest.about,
			title: tr('关于我', 'About Kerwin'),
		}));
	}
	function windowFrame() {
		scrollMax = 0;
		if (!active) return;
		const x = max ? 16 : 146,
			y = max ? 15 : 65,
			w = max ? 992 : 836,
			h = max ? 683 : 605;
		g.shadowColor = '#00173990';
		g.shadowBlur = 15;
		box(x, y, w, h, gradient(x, y, x, y + h, '#b5dcf7', '#6da8d6', '#a1cbe8'), 9, '#e5f7ff');
		g.shadowBlur = 0;
		hit(x, y, w, h, () => {});
		icon(active, x + 12, y + 8, 29);
		text(title(active), x + 49, y + 23, 21, '#143c5d', 700, w - 150);
		// Paint Aero caption symbols as strokes rather than font-dependent glyphs.
		for (let i = 0; i < 3; i++) {
			const bx = x + w - 87 + i * 25;
			box(bx, y + 6, 24, 16, i === 2 ? '#b53f42' : '#588eb8', 3, '#d3eaff');
			g.strokeStyle = '#fff';
			g.lineWidth = 2;
			g.beginPath();
			if (i === 0) {
				g.moveTo(bx + 8, y + 16);
				g.lineTo(bx + 16, y + 16);
			} else if (i === 1) g.rect(bx + 8, y + 10, 8, 8);
			else {
				g.moveTo(bx + 9, y + 11);
				g.lineTo(bx + 15, y + 17);
				g.moveTo(bx + 15, y + 11);
				g.lineTo(bx + 9, y + 17);
			}
			g.stroke();
		}
		const left = x + 8,
			top = y + 43,
			wide = w - 16,
			tall = h - 52;
		box(left, top, wide, tall, '#fff', 4, '#6598ba');
		if (active === 'explorer' || active === 'reader') archive(active, left, top, wide, tall);
		else if (active === 'sandbox') maze(left, top, wide);
		else system(left, top, wide);
	}
	function cursor(x: number, y: number) {
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + 1, y + 24);
		g.lineTo(x + 7, y + 17);
		g.lineTo(x + 13, y + 27);
		g.lineTo(x + 17, y + 24);
		g.lineTo(x + 11, y + 14);
		g.lineTo(x + 21, y + 14);
		g.closePath();
		g.fillStyle = '#fff';
		g.fill();
		g.lineWidth = 1.4;
		g.strokeStyle = '#142739';
		g.stroke();
		g.lineWidth = 1;
	}

	return {
		draw(state: State) {
			language = state.lang;
			hits.length = 0;
			wallpaper(state.wallpaper === 'bliss');
			desktop();
			windowFrame();
			taskbar();
			startMenu();
			if (pointer) cursor(pointer.x, pointer.y);
		},
		move(x: number, y: number) {
			if (pointer?.x === x && pointer.y === y) return false;
			pointer = { x, y };
			return true;
		},
		leave() {
			if (!pointer) return false;
			pointer = null;
			return true;
		},
		click(x: number, y: number): Read | External | null {
			const point = { x, y };
			const region = hits.findLast(({ x, y, w, h }) => inside(x, y, w, h, point));
			const result = region?.run();
			if (!region) startOpen = false;
			return result ?? null;
		},
		wheel(deltaY: number) {
			if (!active || !scrollMax || !deltaY) return false;
			const next = clamp(offset + Math.sign(deltaY), 0, scrollMax);
			if (offset === next) return false;
			offset = next;
			return true;
		},
	};
}
