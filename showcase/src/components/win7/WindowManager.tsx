import type { PointerEvent, ReactNode } from 'react';
import { icons, labels, type App, type Translate } from './model';

export type WindowState = { id: App; x: number; y: number; minimized: boolean; maximized: boolean };

type Props = {
	window: WindowState;
	order: number;
	t: Translate;
	update: (changes: Partial<WindowState>) => void;
	activate: () => void;
	close: () => void;
	children: ReactNode;
};

export default function WindowManager({ window: win, order, t, update, activate, close, children }: Props) {
	function startDrag(event: PointerEvent<HTMLDivElement>) {
		if (event.button !== 0 || win.maximized || (event.target as HTMLElement).closest('button')) return;
		const handle = event.currentTarget;
		const frame = handle.closest<HTMLElement>('.aero-window');
		const area = frame?.parentElement;
		if (!frame || !area || window.getComputedStyle(frame).position !== 'absolute') return;
		const rect = area.getBoundingClientRect();
		const width = area.clientWidth;
		const height = area.clientHeight;
		if (!rect.width || !rect.height || !width || !height) return;
		const start = { x: event.clientX, y: event.clientY, left: frame.offsetLeft, top: frame.offsetTop };
		const id = event.pointerId;
		handle.setPointerCapture(id);
		function move(e: globalThis.PointerEvent) {
			if (e.pointerId !== id) return;
			const x = start.left + ((e.clientX - start.x) * width) / rect.width;
			const y = start.top + ((e.clientY - start.y) * height) / rect.height;
			update({
				x: (Math.max(0, Math.min(x, width - frame!.offsetWidth)) / width) * 100,
				y: (Math.max(0, Math.min(y, height - frame!.offsetHeight)) / height) * 100,
			});
		}
		function stop(e: globalThis.PointerEvent) {
			if (e.pointerId !== id) return;
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('lostpointercapture', stop);
		}
		handle.addEventListener('pointermove', move);
		handle.addEventListener('lostpointercapture', stop);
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
					<span aria-hidden="true">{icons[win.id]} </span>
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
