import { useRef, useState, type PointerEvent } from 'react';
import { workspacePoint } from './workspace-point';

type Point = { x: number; y: number };
type Box = Point & { width: number; height: number };

export function useMarquee() {
	const drag = useRef<{ id: number; start: Point } | null>(null);
	const [box, setBox] = useState<Box | null>(null);
	const [selected, setSelected] = useState<Set<string>>(() => new Set());
	function point(element: HTMLElement, x: number, y: number) {
		const p = workspacePoint(element, x, y);
		return (
			p && {
				x: Math.min(element.clientWidth, Math.max(0, p.x)),
				y: Math.min(element.clientHeight, Math.max(0, p.y)),
			}
		);
	}
	function onPointerDown(event: PointerEvent<HTMLDivElement>) {
		const { target, currentTarget: area, button, pointerType, pointerId } = event;
		if (target !== area || button !== 0) return;
		setSelected(new Set());
		if (pointerType !== 'mouse') return;
		const start = point(area, event.clientX, event.clientY);
		if (!start) return;
		event.preventDefault();
		area.focus({ preventScroll: true });
		drag.current = { start, id: pointerId };
		area.setPointerCapture(pointerId);
	}
	function onPointerMove(event: PointerEvent<HTMLDivElement>) {
		const active = drag.current;
		if (event.pointerId !== active?.id) return;
		const area = event.currentTarget;
		const end = point(area, event.clientX, event.clientY);
		if (!end) return;
		const { start } = active;
		const next = {
			x: Math.min(start.x, end.x),
			y: Math.min(start.y, end.y),
			width: Math.abs(start.x - end.x),
			height: Math.abs(start.y - end.y),
		};
		if (Math.max(next.width, next.height) < 3) {
			setBox(null);
			setSelected(new Set());
			return;
		}
		const visibleArea = area.getBoundingClientRect();
		const hits = new Set<string>();
		for (const node of area.querySelectorAll<HTMLElement>('[data-desktop-icon]')) {
			const rect = node.getBoundingClientRect();
			const clip = node.closest('.aero-doc-icons')?.getBoundingClientRect() ?? visibleArea;
			const left = Math.max(rect.left, visibleArea.left, clip.left);
			const top = Math.max(rect.top, visibleArea.top, clip.top);
			const right = Math.min(rect.right, visibleArea.right, clip.right);
			const bottom = Math.min(rect.bottom, visibleArea.bottom, clip.bottom);
			if (left >= right || top >= bottom) continue;
			const a = workspacePoint(area, left, top);
			const b = workspacePoint(area, right, bottom);
			if (a && b && a.x <= next.x + next.width && b.x >= next.x && a.y <= next.y + next.height && b.y >= next.y)
				hits.add(node.dataset.desktopIcon ?? '');
		}
		setBox(next);
		setSelected(hits);
	}
	function finish(event: PointerEvent<HTMLDivElement>) {
		if (event.pointerId !== drag.current?.id) return;
		drag.current = null;
		setBox(null);
	}
	return {
		box,
		selected,
		handlers: {
			onPointerDown,
			onPointerMove,
			onPointerUp: finish,
			onPointerCancel: finish,
			onLostPointerCapture: finish,
		},
	};
}
