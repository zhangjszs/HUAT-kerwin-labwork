import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import Icon from './Icons';
import { workspacePoint } from './workspace-point';
import { labels, type App, type Translate } from './model';

export type WindowState = { id: App; x: number; y: number; minimized: boolean; maximized: boolean };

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
	const dragCleanup = useRef<(() => void) | null>(null);
	useEffect(() => () => dragCleanup.current?.(), []);

	function startDrag(event: PointerEvent<HTMLDivElement>) {
		if (
			event.button !== 0 ||
			!event.isPrimary ||
			dragCleanup.current ||
			win.maximized ||
			matchMedia('(max-width: 640px)').matches ||
			(event.target as Element).closest('button')
		)
			return;
		const frame = event.currentTarget.closest<HTMLElement>('.aero-window');
		const area = frame?.parentElement;
		if (!frame || !area || getComputedStyle(frame).position !== 'absolute') return;
		const width = area.clientWidth;
		const height = area.clientHeight;
		if (!width || !height) return;
		const origin = workspacePoint(area, event.clientX, event.clientY);
		if (!origin) return;
		const start = { ...origin, left: frame.offsetLeft, top: frame.offsetTop };
		const right = Math.max(0, width - frame.offsetWidth);
		const bottom = Math.max(0, height - frame.offsetHeight);
		const id = event.pointerId;
		let moved = false;
		const workspace = area;
		const atTop = ({ x, y }: { x: number; y: number }) => x >= 0 && x <= width && Math.abs(y) <= 14;
		// Keep capture on the workspace even if activation moves the window in the DOM.
		workspace.setPointerCapture(id);
		function move(e: globalThis.PointerEvent) {
			if (e.pointerId !== id) return;
			const current = workspacePoint(workspace, e.clientX, e.clientY);
			if (!current) {
				onSnapPreview(false);
				return;
			}
			const dx = current.x - start.x;
			const dy = current.y - start.y;
			moved ||= Math.hypot(dx, dy) >= 4;
			if (!moved) return;
			const snap = atTop(current);
			onSnapPreview(snap);
			if (snap) return;
			update({
				x: (Math.max(0, Math.min(start.left + dx, right)) / width) * 100,
				y: (Math.max(0, Math.min(start.top + dy, bottom)) / height) * 100,
			});
		}
		function cleanup() {
			workspace.removeEventListener('pointermove', move);
			workspace.removeEventListener('pointerup', stop);
			workspace.removeEventListener('pointercancel', stop);
			workspace.removeEventListener('lostpointercapture', stop);
			window.removeEventListener('keydown', cancel, true);
			onSnapPreview(false);
			if (workspace.hasPointerCapture(id)) workspace.releasePointerCapture(id);
			dragCleanup.current = null;
		}
		function stop(e: globalThis.PointerEvent) {
			if (e.pointerId !== id) return;
			const current = e.type === 'pointerup' && workspacePoint(workspace, e.clientX, e.clientY);
			cleanup();
			if (moved && current && atTop(current)) {
				update({ x: win.x, y: win.y, maximized: true });
				onSnap();
			}
		}
		function cancel(e: KeyboardEvent) {
			if (e.key !== 'Escape') return;
			e.preventDefault();
			e.stopImmediatePropagation();
			cleanup();
		}
		dragCleanup.current = cleanup;
		window.addEventListener('keydown', cancel, true);
		workspace.addEventListener('pointermove', move);
		workspace.addEventListener('pointerup', stop);
		workspace.addEventListener('pointercancel', stop);
		workspace.addEventListener('lostpointercapture', stop);
	}

	return (
		<section
			className="aero-window"
			hidden={win.minimized}
			data-app={win.id}
			data-maximized={win.maximized}
			aria-labelledby={`caption-${win.id}`}
			onPointerDownCapture={activate}
			onFocusCapture={activate}
			style={{ left: `${win.x}%`, top: `${win.y}%`, zIndex: order }}
		>
			<div className="aero-caption" onPointerDown={startDrag}>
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
		</section>
	);
}
