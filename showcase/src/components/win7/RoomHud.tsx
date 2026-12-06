import Icon from './Icons';
import type { Translate } from './model';

type Controls = {
	t: Translate;
	seated: boolean;
	changeSeat: () => void;
	dark: boolean;
	changeTheme: () => void;
	scan: boolean;
	changeScan: () => void;
	muted: boolean;
	changeMute: () => void;
	changeLanguage: () => void;
	changeWallpaper: () => void;
	powered: boolean;
	changePower: () => void;
	desktop: () => void;
};

export default function RoomHud({
	t,
	seated,
	changeSeat,
	dark,
	changeTheme,
	scan,
	changeScan,
	muted,
	changeMute,
	changeLanguage,
	changeWallpaper,
	powered,
	changePower,
	desktop,
}: Controls) {
	return (
		<aside className="room-hud" aria-label={t('机房控制', 'Room controls')}>
			<div className="room-ident">
				<strong>HUAT / CS LAB</strong>
				<span>{t('微机室 · 042 工位', 'Computer lab · station 042')}</span>
			</div>
			<div className="room-controls">
				<button type="button" className="room-seat" onClick={changeSeat} aria-pressed={seated}>
					<Icon name="focus" /> {seated ? t('环视机房', 'Look around') : t('坐回 042 工位', 'Sit at station 042')}
				</button>
				<button
					type="button"
					aria-label={dark ? t('开灯', 'Turn lights on') : t('关灯', 'Turn lights off')}
					onClick={changeTheme}
				>
					<Icon name="lamp" />
				</button>
				<button type="button" aria-label={t('扫描线', 'Scanlines')} aria-pressed={scan} onClick={changeScan}>
					<Icon name="scan" />
				</button>
				<button
					type="button"
					aria-label={t('静音', 'Mute')}
					aria-pressed={muted}
					data-sound-toggle
					onClick={changeMute}
				>
					<Icon name={muted ? 'mute' : 'volume'} />
				</button>
				<button type="button" aria-label={t('切换语言', 'Switch language')} onClick={changeLanguage}>
					{t('EN', '中文')}
				</button>
				<button type="button" aria-label={t('切换壁纸', 'Switch wallpaper')} onClick={changeWallpaper}>
					<Icon name="wallpaper" />
				</button>
				<button
					type="button"
					aria-label={powered ? t('关闭 CRT 电源', 'Turn CRT off') : t('开启 CRT 电源', 'Turn CRT on')}
					aria-pressed={powered}
					onClick={changePower}
				>
					⏻
				</button>
				<button type="button" onClick={desktop}>
					{t('2D 桌面', '2D desktop')}
				</button>
				<a href="/?mode=classic">{t('经典阅读', 'Classic reading')}</a>
			</div>
			<p>
				{seated
					? t('点击曲面屏操作 · Esc 退回环视', 'Click the curved screen · Esc to look around')
					: t('拖拽环视 · 滚轮缩放 · 点击显像管坐回工位', 'Drag to orbit · scroll to zoom · click the glass to sit')}
			</p>
		</aside>
	);
}
