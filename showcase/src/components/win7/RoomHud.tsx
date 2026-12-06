import Icon from './Icons';
import type { Translate } from './model';

export default function RoomHud({
	t,
	busy,
	enter,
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
	dark: boolean;
	changeTheme: () => void;
	muted: boolean;
	changeMute: () => void;
	powered: boolean;
	changePower: () => void;
}) {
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
				<a href="/?mode=classic">{t('经典阅读', 'Classic reading')}</a>
			</div>
		</aside>
	);
}
