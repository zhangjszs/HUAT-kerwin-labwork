import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { Translate } from '../model';
import type { Sound } from '../sound';
import paintStyles from './paint.css?inline';

const WIDTH = 640;
const HEIGHT = 400;
const HISTORY_LIMIT = 15;

const tools = [
	['pencil', '铅笔', 'Pencil', 'M4 16l-1 5 5-1L20 8l-4-4L4 16zm10-10 4 4'],
	['line', '直线', 'Line', 'M4 20 20 4'],
	['rectangle', '矩形', 'Rectangle', 'M4 6h16v12H4z'],
	['eraser', '橡皮擦', 'Eraser', 'M5 13l8-8 6 6-8 8H9l-4-4v-2zm5-5 6 6'],
] as const;
type Tool = (typeof tools)[number][0];

const palette = [
	['#000000', '黑色', 'Black'],
	['#595959', '深灰', 'Dark gray'],
	['#a6a6a6', '浅灰', 'Light gray'],
	['#ffffff', '白色', 'White'],
	['#8c1717', '深红', 'Dark red'],
	['#db2727', '红色', 'Red'],
	['#f08028', '橙色', 'Orange'],
	['#f7d544', '黄色', 'Yellow'],
	['#6b831c', '橄榄绿', 'Olive'],
	['#1a832e', '绿色', 'Green'],
	['#25b78b', '青绿色', 'Mint'],
	['#168691', '深青', 'Teal'],
	['#49a6e7', '天蓝', 'Sky blue'],
	['#1b4cb7', '蓝色', 'Blue'],
	['#803fa0', '紫色', 'Purple'],
	['#ce518a', '粉色', 'Pink'],
] as const;

type Point = { x: number; y: number };
type Stroke = {
	pointer: number;
	tool: Tool;
	color: string;
	width: number;
	start: Point;
	last: Point;
	before: ImageData;
};

function boardPoint(event: ReactPointerEvent<HTMLCanvasElement>): Point | null {
	const rect = event.currentTarget.getBoundingClientRect();
	if (!rect.width || !rect.height) return null;
	return {
		x: Math.min(WIDTH, Math.max(0, ((event.clientX - rect.left) * WIDTH) / rect.width)),
		y: Math.min(HEIGHT, Math.max(0, ((event.clientY - rect.top) * HEIGHT) / rect.height)),
	};
}

function draw(ctx: CanvasRenderingContext2D, stroke: Stroke, to: Point) {
	const { tool, color, width, start, last, before } = stroke;
	const shape = tool === 'line' || tool === 'rectangle';
	if (shape) ctx.putImageData(before, 0, 0);
	const from = shape ? start : last;
	const ink = tool === 'eraser' ? '#fff' : color;
	ctx.strokeStyle = ink;
	ctx.fillStyle = ink;
	ctx.lineWidth = width;
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.beginPath();
	if (tool === 'rectangle' && from.x !== to.x && from.y !== to.y) {
		ctx.strokeRect(from.x, from.y, to.x - from.x, to.y - from.y);
	} else if (from.x === to.x && from.y === to.y) {
		if (tool !== 'rectangle') {
			ctx.arc(to.x, to.y, width / 2, 0, Math.PI * 2);
			ctx.fill();
		}
	} else {
		ctx.moveTo(from.x, from.y);
		ctx.lineTo(to.x, to.y);
		ctx.stroke();
	}
	stroke.last = to;
}

export default function PaintApp({ t, play }: { t: Translate; play: (sound: Exclude<Sound, 'startup'>) => void }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const context = useRef<CanvasRenderingContext2D | null>(null);
	const stroke = useRef<Stroke | null>(null);
	const undoStack = useRef<ImageData[]>([]);
	const pendingDownloads = useRef(new Map<string, number>());
	const mounted = useRef(false);
	const [tool, setTool] = useState<Tool>('pencil');
	const [color, setColor] = useState<string>(palette[0][0]);
	const [width, setWidth] = useState(4);
	const [undos, setUndos] = useState(0);
	const [notice, setNotice] = useState<'blank' | 'cleared' | 'undone' | 'exported' | 'failed'>('blank');

	useEffect(() => {
		mounted.current = true;
		const ctx = canvas.current?.getContext('2d', { alpha: false, willReadFrequently: true });
		if (ctx) {
			ctx.fillStyle = '#fff';
			ctx.fillRect(0, 0, WIDTH, HEIGHT);
			context.current = ctx;
		} else {
			setNotice('failed');
		}
		const downloads = pendingDownloads.current;
		return () => {
			mounted.current = false;
			stroke.current = null;
			context.current = null;
			for (const [url, timer] of downloads) {
				window.clearTimeout(timer);
				URL.revokeObjectURL(url);
			}
			downloads.clear();
		};
	}, []);

	function remember(before: ImageData) {
		const history = undoStack.current;
		history.push(before);
		if (history.length > HISTORY_LIMIT) history.shift();
		setUndos(history.length);
	}

	function release(pointer: number) {
		const board = canvas.current;
		if (board?.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
	}

	function settle(pointer: number, commit: boolean) {
		const current = stroke.current;
		if (!current || current.pointer !== pointer) return;
		stroke.current = null;
		if (commit) remember(current.before);
		else context.current?.putImageData(current.before, 0, 0);
		release(pointer);
	}

	function undo() {
		if (stroke.current) settle(stroke.current.pointer, false);
		const previous = undoStack.current.pop();
		if (!previous) return;
		context.current?.putImageData(previous, 0, 0);
		setUndos(undoStack.current.length);
		setNotice('undone');
		play('click');
	}

	function clear() {
		if (stroke.current) settle(stroke.current.pointer, false);
		const ctx = context.current;
		if (!ctx) return;
		remember(ctx.getImageData(0, 0, WIDTH, HEIGHT));
		ctx.fillStyle = '#fff';
		ctx.fillRect(0, 0, WIDTH, HEIGHT);
		setNotice('cleared');
		play('click');
	}

	function download() {
		if (stroke.current) settle(stroke.current.pointer, false);
		const board = canvas.current;
		if (!board || !context.current) return;
		play('click');
		board.toBlob((blob) => {
			if (!mounted.current) return;
			if (!blob) {
				setNotice('failed');
				return;
			}
			const url = URL.createObjectURL(blob);
			const anchor = document.createElement('a');
			anchor.href = url;
			anchor.download = 'HUAT-LabOS-Paint.png';
			document.body.append(anchor);
			anchor.click();
			anchor.remove();
			const timer = window.setTimeout(() => {
				URL.revokeObjectURL(url);
				pendingDownloads.current.delete(url);
			}, 1000);
			pendingDownloads.current.set(url, timer);
			setNotice('exported');
		}, 'image/png');
	}

	return (
		<section
			className="aero-paint"
			data-paint
			aria-label={t('画图', 'Paint')}
			onKeyDown={(event) => {
				if (event.key === 'Escape' && stroke.current) {
					event.preventDefault();
					event.stopPropagation();
					settle(stroke.current.pointer, false);
				}
				if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'z') {
					event.preventDefault();
					event.stopPropagation();
					undo();
				}
			}}
		>
			<style>{paintStyles}</style>
			<div className="paint-tools" role="group" aria-label={t('绘图工具', 'Drawing tools')}>
				{tools.map(([id, zh, en, path]) => (
					<button
						key={id}
						type="button"
						data-paint-tool={id}
						aria-pressed={tool === id}
						onClick={() => {
							setTool(id);
							play('click');
						}}
					>
						<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
							<path
								d={path}
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
							/>
						</svg>
						{t(zh, en)}
					</button>
				))}
				<label>
					{t('线宽', 'Width')}
					<select
						data-paint-width
						value={width}
						onChange={(event) => {
							setWidth(Number(event.currentTarget.value));
							play('click');
						}}
					>
						{[1, 2, 4, 8, 16, 24].map((value) => (
							<option value={value} key={value}>
								{value} px
							</option>
						))}
					</select>
				</label>
			</div>
			<div className="paint-colors" role="group" aria-label={t('16 色调色板', '16-color palette')}>
				{palette.map(([value, zh, en]) => (
					<button
						key={value}
						type="button"
						data-paint-color={value}
						aria-label={t(zh, en)}
						title={t(zh, en)}
						aria-pressed={color === value}
						onClick={() => {
							setColor(value);
							play('click');
						}}
					>
						<span style={{ backgroundColor: value }} aria-hidden="true" />
					</button>
				))}
			</div>
			<div className="paint-paper">
				<canvas
					width={WIDTH}
					height={HEIGHT}
					data-paint-canvas
					tabIndex={0}
					aria-label={t('绘图画布；拖动鼠标或触摸绘制', 'Drawing canvas; drag with a pointer to draw')}
					ref={canvas}
					onPointerDown={(event) => {
						if (event.button !== 0 || stroke.current || !context.current) return;
						const point = boardPoint(event);
						if (!point) return;
						event.preventDefault();
						const board = event.currentTarget;
						try {
							board.setPointerCapture(event.pointerId);
						} catch {
							return;
						}
						board.focus({ preventScroll: true });
						const current: Stroke = {
							pointer: event.pointerId,
							tool,
							color,
							width,
							start: point,
							last: point,
							before: context.current.getImageData(0, 0, WIDTH, HEIGHT),
						};
						stroke.current = current;
						setNotice('blank');
						if (tool === 'pencil' || tool === 'eraser') draw(context.current, current, point);
					}}
					onPointerMove={(event) => {
						const current = stroke.current;
						if (!current || current.pointer !== event.pointerId || !context.current) return;
						const point = boardPoint(event);
						if (point && (point.x !== current.last.x || point.y !== current.last.y))
							draw(context.current, current, point);
					}}
					onPointerUp={(event) => {
						const current = stroke.current;
						if (!current || current.pointer !== event.pointerId || !context.current) return;
						const point = boardPoint(event) ?? current.last;
						if (
							current.tool === 'line' ||
							current.tool === 'rectangle' ||
							point.x !== current.last.x ||
							point.y !== current.last.y
						)
							draw(context.current, current, point);
						settle(
							event.pointerId,
							current.tool !== 'rectangle' || point.x !== current.start.x || point.y !== current.start.y
						);
					}}
					onPointerCancel={(event) => settle(event.pointerId, false)}
					onLostPointerCapture={(event) => settle(event.pointerId, false)}
				>
					{t('当前浏览器不支持画布。', 'This browser does not support the canvas.')}
				</canvas>
			</div>
			<div className="paint-actions">
				<button type="button" data-paint-action="undo" disabled={!undos} onClick={undo}>
					{t('撤销', 'Undo')}
				</button>
				<button type="button" data-paint-action="clear" onClick={clear}>
					{t('清空', 'Clear')}
				</button>
				<button type="button" data-paint-action="download" onClick={download}>
					{t('下载 PNG', 'Download PNG')}
				</button>
				<span data-paint-history>{t(`撤销 ${undos}/${HISTORY_LIMIT}`, `Undo ${undos}/${HISTORY_LIMIT}`)}</span>
			</div>
			<p className="paint-notice" role="status">
				{notice === 'cleared'
					? t('已清空，可撤销。', 'Canvas cleared. You can undo it.')
					: notice === 'undone'
						? t('已撤销。', 'Undone.')
						: notice === 'exported'
							? t('PNG 已交给浏览器下载。', 'PNG download started.')
							: notice === 'failed'
								? t('当前浏览器无法使用画布或导出图片。', 'The browser could not draw or export this image.')
								: t('画作仅在本机处理。', 'All drawing happens on this device.')}
			</p>
		</section>
	);
}
