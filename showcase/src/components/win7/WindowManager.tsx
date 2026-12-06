import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import Icon from './Icons';
import { workspacePoint } from './workspace-point';
import { labels, type Translate, type WindowState } from './model';
import './window-sizing.css';

export type { WindowState } from './model';

const resizeDirections = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
type ResizeDirection = (typeof resizeDirections)[number];

type Props = {
	window: WindowState;
	order: number;
	t: Translate;
	update: (changes: Partial<WindowState>) => void;
	activate: () => void;
	close: () => void;
	onSnap: () => void;
	onSnapPreview: (show: boolean) => void;
	children: ReactNode;
};

function clamp(value: number, min: number, max: number) {
	return Math.max(min, Math.min(value, max));
}

function resizeAxis(start: number, size: number, delta: number, limit: number, minimum: number, edge: number) {
	const min = Math.min(limit, minimum);
	const near = clamp(start, 0, limit - min);
	const far = clamp(start + size, near + min, limit);
	if (edge < 0) return [clamp(near + delta, 0, far - min), far] as const;
	if (edge > 0) return [near, clamp(far + delta, near + min, limit)] as const;
	return [near, far] as const;
}

function gestureOrigin(event: PointerEvent<HTMLElement>) {
	if (event.button !== 0 || !event.isPrimary || matchMedia('(max-width: 640px)').matches) return null;
	const frame = event.currentTarget.closest<HTMLElement>('.aero-window');
	const area = frame?.parentElement;
	if (!frame || !area || getComputedStyle(frame).position !== 'absolute') return null;
	const width = area.clientWidth;
	const height = area.clientHeight;
	const point = workspacePoint(area, event.clientX, event.clientY);
	if (!point || !width || !height) return null;
	return {
		area,
		width,
		height,
		point,
		left: frame.offsetLeft,
		top: frame.offsetTop,
		frameWidth: frame.offsetWidth,
		frameHeight: frame.offsetHeight,
	};
}

function trackPointer(
	area: HTMLElement,
	id: number,
	handlers: {
		move: (event: globalThis.PointerEvent, capture: () => void) => void;
		end: (event: globalThis.PointerEvent | null) => void;
	},
	eagerCapture: boolean
) {
	function capture() {
		if (!area.hasPointerCapture(id)) area.setPointerCapture(id);
	}
	function cleanup() {
		window.removeEventListener('pointermove', move, true);
		window.removeEventListener('pointerup', stop, true);
		window.removeEventListener('pointercancel', stop, true);
		window.removeEventListener('keydown', key, true);
		window.removeEventListener('blur', cancel);
		window.removeEventListener('resize', cancel);
		area.removeEventListener('lostpointercapture', stop);
		if (area.hasPointerCapture(id)) area.releasePointerCapture(id);
	}
	function move(event: globalThis.PointerEvent) {
		if (event.pointerId === id) handlers.move(event, capture);
	}
	function stop(event: globalThis.PointerEvent) {
		if (event.pointerId !== id) return;
		cleanup();
		handlers.end(event.type === 'pointerup' ? event : null);
	}
	function cancel() {
		cleanup();
		handlers.end(null);
	}
	function key(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		event.stopImmediatePropagation();
		cancel();
	}
	window.addEventListener('pointermove', move, true);
	window.addEventListener('pointerup', stop, true);
	window.addEventListener('pointercancel', stop, true);
	window.addEventListener('keydown', key, true);
	window.addEventListener('blur', cancel);
	window.addEventListener('resize', cancel);
	area.addEventListener('lostpointercapture', stop);
	if (eagerCapture) capture();
	return cleanup;
}

export default function WindowManager({
	window: win,
	order,
	t,
	update,
	activate,
	close,
	onSnap,
	onSnapPreview,
	children,
}: Props) {
	const gestureCleanup = useRef<(() => void) | null>(null);
	const previewCallback = useRef(onSnapPreview);
	previewCallback.current = onSnapPreview;
	useEffect(
		() => () => {
			if (!gestureCleanup.current) return;
			gestureCleanup.current();
			previewCallback.current(false);
		},
		[]
	);

	function startDrag(event: PointerEvent<HTMLDivElement>) {
		if (gestureCleanup.current || win.maximized || (event.target as Element).closest('button')) return;
		const origin = gestureOrigin(event);
		if (!origin) return;
		const { area, width, height, point, left, top, frameWidth, frameHeight } = origin;
		const right = Math.max(0, width - frameWidth);
		const bottom = Math.max(0, height - frameHeight);
		const atTop = (p: { x: number; y: number }) => p.x >= 0 && p.x <= width && Math.abs(p.y) <= 14;
		let moved = false;

		function apply(p: { x: number; y: number }) {
			update({
				x: (clamp(left + p.x - point.x, 0, right) / width) * 100,
				y: (clamp(top + p.y - point.y, 0, bottom) / height) * 100,
			});
		}

		gestureCleanup.current = trackPointer(
			area,
			event.pointerId,
			{
				move(e, capture) {
					const current = workspacePoint(area, e.clientX, e.clientY);
					if (!current) return onSnapPreview(false);
					if (!moved) {
						if (Math.hypot(current.x - point.x, current.y - point.y) < 4) return;
						moved = true;
						// Capture only once dragging: short clicks must still reach the caption for dblclick.
						capture();
					}
					const snap = atTop(current);
					onSnapPreview(snap);
					if (!snap) apply(current);
				},
				end(e) {
					gestureCleanup.current = null;
					onSnapPreview(false);
					if (!moved) return;
					const current = e && workspacePoint(area, e.clientX, e.clientY);
					if (!current) {
						update({ x: win.x, y: win.y });
					} else if (atTop(current)) {
						update({ x: win.x, y: win.y, maximized: true });
						onSnap();
					} else {
						apply(current);
					}
				},
			},
			false
		);
	}

	function startResize(event: PointerEvent<HTMLSpanElement>, direction: ResizeDirection) {
		if (gestureCleanup.current || win.maximized) return;
		const origin = gestureOrigin(event);
		if (!origin) return;
		event.preventDefault();
		const { area, width, height, point, left, top, frameWidth, frameHeight } = origin;
		const previous = { x: win.x, y: win.y, width: win.width, height: win.height };
		let changed = false;

		function apply(e: globalThis.PointerEvent) {
			const current = workspacePoint(area, e.clientX, e.clientY);
			if (!current) return false;
			const dx = current.x - point.x;
			const dy = current.y - point.y;
			if (!changed && Math.hypot(dx, dy) < 1) return true;
			const xEdge = direction.includes('w') ? -1 : direction.includes('e') ? 1 : 0;
			const yEdge = direction.includes('n') ? -1 : direction.includes('s') ? 1 : 0;
			const [x1, x2] = resizeAxis(left, frameWidth, dx, width, 320, xEdge);
			const [y1, y2] = resizeAxis(top, frameHeight, dy, height, 220, yEdge);
			changed = true;
			update({
				x: (x1 / width) * 100,
				y: (y1 / height) * 100,
				width: ((x2 - x1) / width) * 100,
				height: ((y2 - y1) / height) * 100,
			});
			return true;
		}

		gestureCleanup.current = trackPointer(
			area,
			event.pointerId,
			{
				move: apply,
				end(e) {
					gestureCleanup.current = null;
					if ((!e || !apply(e)) && changed) update(previous);
				},
			},
			true
		);
	}

	const sized = win.width !== undefined && win.height !== undefined;
	const style = {
		left: `${win.x}%`,
		top: `${win.y}%`,
		zIndex: order,
		'--aero-sized-width': sized ? `${win.width}%` : undefined,
		'--aero-sized-height': sized ? `${win.height}%` : undefined,
	} as CSSProperties;
	return (
		<section
			className="aero-window"
			hidden={win.minimized}
			data-app={win.id}
			data-maximized={win.maximized}
			data-window-sized={sized || undefined}
			aria-labelledby={`caption-${win.id}`}
			onPointerDownCapture={activate}
			onFocusCapture={activate}
			style={style}
		>
			<div
				className="aero-caption"
				onPointerDown={startDrag}
				onDoubleClick={(event) => {
					if ((event.target as Element).closest('button') || matchMedia('(max-width: 640px)').matches) return;
					update({ maximized: !win.maximized });
				}}
			>
				<span id={`caption-${win.id}`}>
					<Icon name={win.id} />
					{t(...labels[win.id])}
				</span>
				<div className="aero-controls">
					<button type="button" onClick={() => update({ minimized: true })} aria-label={t('最小化', 'Minimize')}>
						−
					</button>
					<button
						type="button"
						onClick={() => update({ maximized: !win.maximized })}
						aria-label={win.maximized ? t('还原', 'Restore') : t('最大化', 'Maximize')}
					>
						{win.maximized ? '❐' : '□'}
					</button>
					<button type="button" onClick={close} aria-label={t('关闭', 'Close')}>
						×
					</button>
				</div>
			</div>
			<div className="aero-body">{children}</div>
			{!win.maximized &&
				resizeDirections.map((direction) => (
					<span
						key={direction}
						className="aero-resize"
						data-resize={direction}
						aria-hidden="true"
						onPointerDown={(event) => startResize(event, direction)}
					/>
				))}
		</section>
	);
}
