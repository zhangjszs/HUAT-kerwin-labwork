import { useLayoutEffect, useRef } from 'react';
import type { Translate } from './model';

export type MenuPoint = { x: number; y: number };

export default function DesktopContextMenu({
	t,
	anchor,
	dismiss,
	refresh,
	wallpaper,
	properties,
	newFile,
	removeFile,
}: {
	t: Translate;
	anchor: MenuPoint;
	dismiss: (restoreFocus: boolean) => void;
	refresh: () => void;
	wallpaper: () => void;
	properties: () => void;
	newFile: () => void;
	removeFile?: () => void;
}) {
	const menu = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const element = menu.current;
		const area = element?.parentElement;
		if (!element || !area) return;
		function clamp() {
			if (!element || !area) return;
			element.style.left = `${Math.max(0, Math.min(anchor.x, area.clientWidth - element.offsetWidth))}px`;
			element.style.top = `${Math.max(0, Math.min(anchor.y, area.clientHeight - element.offsetHeight))}px`;
		}
		clamp();
		element.querySelector('button')?.focus({ preventScroll: true });
		const resize = new ResizeObserver(clamp);
		resize.observe(area);
		resize.observe(element);
		function outside(event: PointerEvent) {
			if (!(event.target instanceof Node) || !element?.contains(event.target)) dismiss(false);
		}
		function escape(event: KeyboardEvent) {
			if (event.key !== 'Escape') return;
			event.preventDefault();
			event.stopImmediatePropagation();
			dismiss(true);
		}
		const blur = () => dismiss(false);
		window.addEventListener('pointerdown', outside, true);
		window.addEventListener('keydown', escape, true);
		window.addEventListener('blur', blur);
		return () => {
			resize.disconnect();
			window.removeEventListener('pointerdown', outside, true);
			window.removeEventListener('keydown', escape, true);
			window.removeEventListener('blur', blur);
		};
	}, [anchor, dismiss]);
	return (
		<div
			className="aero-context"
			ref={menu}
			role="menu"
			aria-label={t('桌面菜单', 'Desktop menu')}
			onContextMenu={(event) => event.preventDefault()}
			onKeyDown={(event) => {
				const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
				if (event.key === 'Tab') {
					dismiss(false);
					return;
				}
				if (!keys.includes(event.key)) return;
				event.preventDefault();
				const items = Array.from(event.currentTarget.querySelectorAll('button'));
				const current = items.indexOf(document.activeElement as HTMLButtonElement);
				const next =
					event.key === 'Home'
						? 0
						: event.key === 'End'
							? items.length - 1
							: (current + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
				items[next]?.focus();
			}}
		>
			{removeFile ? (
				<button type="button" role="menuitem" onClick={removeFile}>
					{t('移入回收站', 'Move to Recycle Bin')}
				</button>
			) : (
				<>
					<button type="button" role="menuitem" onClick={refresh}>
						{t('刷新', 'Refresh')}
					</button>
					<button type="button" role="menuitem" onClick={wallpaper}>
						{t('切换壁纸', 'Switch wallpaper')}
					</button>
					<button type="button" role="menuitem" onClick={newFile}>
						{t('新建文本文档', 'New text document')}
					</button>
					<button type="button" role="menuitem" onClick={properties}>
						{t('系统属性', 'System Properties')}
					</button>
				</>
			)}
		</div>
	);
}
