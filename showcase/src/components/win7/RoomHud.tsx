import { useEffect, useState } from 'react';
import Icon from './Icons';
import type { Translate } from './model';

export default function RoomHud({
	t,
	busy,
	enter,
	resetView,
	dark,
	changeTheme,
	muted,
	changeMute,
	powered,
	changePower,
}: {
	t: Translate;
	busy: boolean;
	enter: () => void;
	resetView: () => void;
	dark: boolean;
	changeTheme: () => void;
	muted: boolean;
	changeMute: () => void;
	powered: boolean;
	changePower: () => void;
}) {
	const [hint, setHint] = useState(() => {
		try {
			return sessionStorage.getItem('lab-room-hint') !== 'seen';
		} catch {
			return true;
		}
	});
	useEffect(() => {
		if (!hint || busy) return;
		function hide() {
			setHint(false);
			try {
				sessionStorage.setItem('lab-room-hint', 'seen');
			} catch {
				// Keep the hint one-shot even if persistence is blocked.
			}
		}
		function interacted(event: Event) {
			if (event.target instanceof Element && event.target.closest('.crt-canvas')) hide();
		}
		const timer = window.setTimeout(hide, 8500);
		window.addEventListener('pointerdown', interacted, { passive: true });
		window.addEventListener('wheel', interacted, { passive: true });
		return () => {
			window.clearTimeout(timer);
			window.removeEventListener('pointerdown', interacted);
			window.removeEventListener('wheel', interacted);
		};
	}, [hint, busy]);
	const lightLabel = dark ? t('开灯', 'Turn lights on') : t('关灯', 'Turn lights off');
	return (
		<aside className="room-hud" aria-label={t('042 号机房控制', 'Station 042 controls')} inert={busy}>
			<div className="room-controls">
				<button type="button" className="room-seat" onClick={powered ? enter : changePower}>
					<Icon name={powered ? 'focus' : 'power'} />
					{powered ? t('进入电脑', 'Enter computer') : t('开启电脑', 'Power on')}
				</button>
				<button type="button" aria-label={lightLabel} title={lightLabel} onClick={changeTheme}>
					<Icon name="lamp" />
				</button>
				<button
					type="button"
					aria-label={t('静音', 'Mute')}
					title={t('静音', 'Mute')}
					aria-pressed={muted}
					data-sound-toggle
					onClick={changeMute}
				>
					<Icon name={muted ? 'mute' : 'volume'} />
				</button>
				<button
					type="button"
					onClick={resetView}
					aria-label={t('回正镜头', 'Reset camera')}
					title={t('回正镜头', 'Reset camera')}
				>
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
						<circle cx="12" cy="12" r="6.5" />
						<path d="M12 2v5m0 10v5M2 12h5m10 0h5" />
						<circle cx="12" cy="12" r="1.1" fill="currentColor" />
					</svg>
					{t('回正', 'Reset')}
				</button>
				<a href="/?mode=classic">{t('经典阅读', 'Classic reading')}</a>
			</div>
			{hint && !busy && (
				<p className="room-gesture-hint">{t('拖动环视 · 滚轮靠近', 'Drag to look around · scroll to move closer')}</p>
			)}
		</aside>
	);
}
