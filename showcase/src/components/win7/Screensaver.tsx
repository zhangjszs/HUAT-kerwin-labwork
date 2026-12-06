import { useEffect, useRef } from 'react';
import css from './screensaver.css?inline';

type Props = { lang: 'zh' | 'en'; onWake: () => void };

const stars = Array.from({ length: 105 }, (_, i) => ({
	x: (((i + 1) * 4571) % 9973) / 9973,
	y: (((i + 1) * 1093) % 7333) / 7333,
	depth: (((i + 1) * 263) % 347) / 347,
}));

export default function Screensaver({ lang, onWake }: Props) {
	const overlay = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const wake = useRef(onWake);
	const closed = useRef(false);
	useEffect(() => {
		wake.current = onWake;
	}, [onWake]);
	useEffect(() => {
		overlay.current?.focus({ preventScroll: true });
		function end(event: Event) {
			event.preventDefault();
			event.stopImmediatePropagation();
			if (!closed.current) {
				closed.current = true;
				wake.current();
			}
		}
		function hold(event: Event) {
			event.preventDefault();
			event.stopImmediatePropagation();
		}
		function move(event: PointerEvent) {
			if (event.movementX || event.movementY) end(event);
		}
		window.addEventListener('keydown', end, true);
		window.addEventListener('pointermove', move, true);
		window.addEventListener('pointerdown', hold, true);
		window.addEventListener('click', end, true);
		return () => {
			window.removeEventListener('keydown', end, true);
			window.removeEventListener('pointermove', move, true);
			window.removeEventListener('pointerdown', hold, true);
			window.removeEventListener('click', end, true);
		};
	}, []);
	useEffect(() => {
		const node = canvas.current;
		const ctx = node?.getContext('2d');
		if (!node || !ctx) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		let frame = 0;
		function paint(ms: number) {
			if (!node || !ctx) return;
			const w = node.width;
			const h = node.height;
			ctx.fillStyle = '#02050c';
			ctx.fillRect(0, 0, w, h);
			const time = reduce.matches ? 0 : ms * 0.00008;
			for (const star of stars) {
				const z = (star.depth + time) % 1;
				const spread = 0.6 + z * 1.2;
				const x = (0.5 + (star.x - 0.5) * spread) * w;
				const y = (0.5 + (star.y - 0.5) * spread) * h;
				const radius = 0.65 + z * 2.4;
				ctx.fillStyle = `rgba(222, 240, 255, ${0.28 + z * 0.68})`;
				ctx.fillRect(x, y, radius, radius);
			}
			if (!reduce.matches) frame = requestAnimationFrame(paint);
		}
		function resize() {
			if (!node) return;
			node.width = Math.max(1, Math.min(1920, window.innerWidth));
			node.height = Math.max(1, Math.min(1080, window.innerHeight));
			cancelAnimationFrame(frame);
			paint(performance.now());
		}
		resize();
		window.addEventListener('resize', resize);
		reduce.addEventListener('change', resize);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', resize);
			reduce.removeEventListener('change', resize);
		};
	}, []);
	const label = lang === 'zh' ? '屏幕保护程序' : 'Screensaver';
	return (
		<div className="aero-screensaver" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={overlay}>
			<style>{css}</style>
			<canvas ref={canvas} aria-hidden="true" />
			<div>
				<p>HUAT-PC042</p>
				<strong className="aero-lock-label">{lang === 'zh' ? '机房屏幕已锁定' : 'Lab screen locked'}</strong>
				<span>
					{lang === 'zh' ? '移动指针、点击或按任意键唤醒' : 'Move the pointer, click or press any key to wake'}
				</span>
			</div>
		</div>
	);
}
