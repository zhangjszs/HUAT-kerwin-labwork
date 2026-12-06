import { useEffect, useRef, useState } from 'react';
import { apps, icons, labels, type App, type Translate } from './model';
import type { WindowState } from './WindowManager';

type Props = {
	t: Translate;
	windows: WindowState[];
	active?: App;
	launch: (id: App) => void;
	task: (id: App) => void;
	dark: boolean;
	theme: () => void;
	language: () => void;
	scan: boolean;
	scanlines: () => void;
	focus: boolean;
	toggleFocus: () => void;
};

export default function Taskbar({
	t,
	windows,
	active,
	launch,
	task,
	dark,
	theme,
	language,
	scan,
	scanlines,
	focus,
	toggleFocus,
}: Props) {
	const [start, setStart] = useState(false);
	const startButton = useRef<HTMLButtonElement>(null);
	const startPanel = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!start) return;
		startPanel.current?.querySelector('button')?.focus();
		function dismiss(event: KeyboardEvent) {
			if (event.key === 'Escape' && !event.defaultPrevented) {
				event.preventDefault();
				setStart(false);
				startButton.current?.focus();
			}
		}
		function outside(event: PointerEvent) {
			const target = event.target as Node | null;
			if (target && !startPanel.current?.contains(target) && !startButton.current?.contains(target)) setStart(false);
		}
		window.addEventListener('keydown', dismiss, true);
		window.addEventListener('pointerdown', outside);
		return () => {
			window.removeEventListener('keydown', dismiss, true);
			window.removeEventListener('pointerdown', outside);
		};
	}, [start]);
	return (
		<footer className="aero-taskbar">
			<button
				ref={startButton}
				type="button"
				className="aero-start"
				aria-expanded={start}
				aria-controls="aero-start-menu"
				onClick={() => setStart(!start)}
			>
				{t('开始', 'Start')}
			</button>
			<div id="aero-start-menu" className="aero-start-menu" ref={startPanel} hidden={!start}>
				<strong>HUAT LABWORK</strong>
				{apps.map((id) => (
					<button
						key={id}
						type="button"
						onClick={() => {
							setStart(false);
							launch(id);
						}}
					>
						{icons[id]} {t(...labels[id])}
					</button>
				))}
				<a href="/?mode=classic">{t('经典阅读', 'Classic reading')}</a>
			</div>
			<div className="aero-tasks" aria-label={t('打开的窗口', 'Open windows')}>
				{windows.map((win) => (
					<button
						key={win.id}
						type="button"
						onClick={() => task(win.id)}
						data-task={win.id}
						aria-label={t(...labels[win.id])}
						aria-pressed={active === win.id}
						title={t(...labels[win.id])}
					>
						{icons[win.id]} <span>{t(...labels[win.id])}</span>
					</button>
				))}
			</div>
			<div className="aero-tray" aria-label={t('系统托盘', 'System tray')}>
				<button type="button" onClick={language} title={t('切换语言', 'Switch language')}>
					{t('EN', '中文')}
				</button>
				<button type="button" onClick={theme} aria-pressed={dark} title={t('切换机房灯光', 'Toggle room lighting')}>
					{dark ? '☀' : '☾'}
				</button>
				<button type="button" onClick={scanlines} aria-pressed={scan} title={t('CRT 扫描线', 'CRT scanlines')}>
					▤
				</button>
				<button type="button" onClick={toggleFocus} aria-pressed={focus} title={t('聚焦屏幕', 'Focus screen')}>
					⛶
				</button>
				<a href="/?mode=classic" title={t('经典阅读', 'Classic reading')}>
					{t('经典', 'Classic')}
				</a>
			</div>
		</footer>
	);
}
