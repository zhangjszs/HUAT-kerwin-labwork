import { useId } from 'react';
import type { App } from './model';

export type IconName =
	| App
	| 'home'
	| 'workstation'
	| 'github'
	| 'start'
	| 'user'
	| 'volume'
	| 'mute'
	| 'wallpaper'
	| 'lamp'
	| 'scan'
	| 'focus'
	| 'power'
	| 'network'
	| 'recycle-full'
	| 'document'
	| 'screensaver';

export default function Icon({ name }: { name: IconName }) {
	const id = useId();
	const fill = `url(#${id})`;
	const line = '#23466a';
	const gradient =
		name === 'reader' ? ['#fff4a7', '#d99a2a'] : name === 'labs' ? ['#ddeaff', '#4174af'] : ['#f5fcff', '#5e9cd3'];
	const network = (
		<>
			<path d="M9 21v6h14v-4" fill="none" stroke="#adceec" strokeWidth="2" />
			<rect x="2" y="4" width="18" height="15" rx="2" fill={fill} stroke={line} />
			<rect x="4.5" y="6.5" width="13" height="9" rx="1" fill="#206dac" />
			<path d="m6 13 6-5h4v1.5L11 14Z" fill="#94e4ff" />
			<rect x="14" y="14" width="16" height="13" rx="2" fill={fill} stroke={line} />
			<rect x="16.5" y="16.5" width="11" height="7" rx="1" fill="#206dac" />
			<path d="m18 22 5-4h3v1l-4 3Z" fill="#94e4ff" />
			<circle cx="26" cy="25" r="1" fill="#76d692" />
		</>
	);
	const bin = (full: boolean) => (
		<>
			{full && <path d="m7 11-1-6 9 2 2-4 10 4-2 9Z" fill="#fffce1" stroke="#6f95ad" />}
			<path d="m7 11 2 16q7 4 14 0l2-16" fill={fill} stroke={line} />
			<ellipse cx="16" cy="11" rx="9" ry="3" fill="#d6effc" stroke={line} />
			{full && <path d="m10 10 3-3 9 2v2l-9 1Z" fill="#f8fdff" stroke="#92aec0" />}
			<path d="m14 17 3-2 3 4-2 1-2-3m3 5-2 3-4-1 1-2 3 1m-5-2 1-4" fill="none" stroke="#26865d" strokeWidth="1.4" />
		</>
	);
	const documentArt = (
		<>
			<path d="M7 3h12l6 6v20H7Z" fill={fill} stroke={line} />
			<path d="M19 3v6h6M11 14h10m-10 4h10m-10 4h8" fill="none" stroke="#36628a" />
		</>
	);
	const art = {
		network,
		document: documentArt,
		editor: documentArt,
		recycle: bin(false),
		'recycle-full': bin(true),
		calc: (
			<>
				<rect x="6" y="2.5" width="20" height="27" rx="3" fill={fill} stroke={line} />
				<rect x="9" y="6" width="14" height="6" rx="1" fill="#d2f2d5" stroke="#376a61" />
				<path
					d="M10 16h2m3 0h2m3 0h2m-12 4h2m3 0h2m3 0h2m-12 4h2m3 0h2m3 0h2"
					stroke={line}
					strokeWidth="2.3"
					strokeLinecap="round"
				/>
			</>
		),
		screensaver: (
			<>
				<rect x="2.5" y="4" width="27" height="20" rx="2.5" fill={fill} stroke={line} />
				<rect x="5" y="7" width="22" height="14" rx="1" fill="#10213c" />
				<path d="M16 10v8m-4-4h8m3-4h2m-16 8h2" stroke="#effaff" />
				<path d="M16 24v4m-6 0h12" stroke={line} strokeWidth="2" />
			</>
		),
		traffic: network,
		cmd: (
			<>
				<rect x="2" y="5" width="28" height="22" rx="2.5" fill="#182532" stroke={line} />
				<path d="M3 8h26" stroke="#9eb5ca" />
				<path
					d="M11 13H6v8h5m4-6h.2m-.2 4h.2m3-6 3 8m2-7 4 3-4 3"
					fill="none"
					stroke="#ebf6fd"
					strokeWidth="1.35"
					strokeLinecap="round"
				/>
			</>
		),
		paint: (
			<>
				<path
					d="M18 3C9 2 3 8 3 16c0 7 5 12 12 12 3 0 4-2 3-4-1-2 .2-4 2-4h4c8-1 5-15-6-17Z"
					fill={fill}
					stroke={line}
				/>
				<circle cx="10" cy="10" r="2.2" fill="#e43841" />
				<circle cx="8" cy="16" r="2.2" fill="#ffd13e" />
				<circle cx="12" cy="22" r="2.2" fill="#39a66b" />
				<path d="m15 20 4-3 9-11c1-1 2 0 1 1l-7 12-4 3-3 2z" fill="#344c72" stroke="#fcf1d3" />
			</>
		),
		games: (
			<>
				<rect x="6" y="4" width="15" height="22" rx="2" transform="rotate(-14 13 15)" fill={fill} stroke={line} />
				<rect x="12" y="6" width="14" height="22" rx="2" transform="rotate(12 19 17)" fill="#f9fdff" stroke={line} />
				<path
					d="M20 13c-5 2-7 5-4 7 1 .7 2 .4 3-.2l-1 3 4 .7-.4-3c2 2 5 .5 4-1.8-.6-1.7-2.3-3.4-5.6-5.7Z"
					fill="#205284"
				/>
				<path d="m9 11 2 2-1 3-2-2z" fill="#ad2834" />
			</>
		),
		power: (
			<path
				d="M16 3.5v12M9 8.7a11 11 0 1 0 14 0"
				fill="none"
				stroke="currentColor"
				strokeWidth="2.7"
				strokeLinecap="round"
			/>
		),
		explorer: (
			<>
				<rect x="3" y="4" width="26" height="20" rx="3" fill={fill} stroke={line} />
				<rect x="6" y="7" width="20" height="13" rx="1.5" fill="#226da0" />
				<path d="M8 17 16 9h8v3l-6 6Z" fill="#80d0fe" />
				<path d="M13 24h6v4h5v2H8v-2h5Z" fill="#48769a" stroke={line} />
			</>
		),
		reader: (
			<>
				<path d="M3 7h10l3 3h13v16H3Z" fill="#c48124" stroke="#9c6220" />
				<path d="M7 5h13l4 4v14H7Z" fill="#f4f9ff" stroke="#7896a8" />
				<path d="M3 13h28l-4 14H1Z" fill={fill} stroke="#9c6220" />
				<path d="M5 15h22" stroke="#fff3af" />
			</>
		),
		labs: (
			<>
				<rect x="3" y="4" width="26" height="23" rx="3" fill={fill} stroke={line} />
				<path d="M5 11h22v13H5Z" fill="#e8f6ff" />
				<path d="M8 8h4m4 0h1" stroke="#fff" strokeWidth="2" />
				<path d="m14 13 5 2-4 4 2 2-3 3-3-3 2-3-2-2Z" fill="#619254" stroke="#356050" />
			</>
		),
		about: (
			<>
				<path d="M6 4h17l4 4v20H6Z" fill="#eff9ff" stroke={line} />
				<path d="M6 4h17l4 4H6Z" fill={fill} />
				<path d="M9 12h14m-14 4h14m-14 4h14m-14 4h9" stroke="#80a9ce" />
				<path d="M10 3v5m5-5v5m5-5v5" stroke="#23466a" strokeWidth="1.5" />
			</>
		),
		system: (
			<>
				<rect x="4" y="5" width="24" height="18" rx="2" fill={fill} stroke={line} />
				<path d="M7 9h18v10H7Z" fill="#145582" />
				<path d="M9 15h4l2-4 3 6 2-3h3" fill="none" stroke="#b9f4ff" strokeWidth="1.5" />
				<path d="M13 24h6v3h4v2H9v-2h4Z" fill={fill} stroke={line} />
			</>
		),
		workstation: (
			<>
				<rect x="3" y="4" width="26" height="19" rx="2.5" fill={fill} stroke={line} />
				<path d="M6 7h20v13H6Z" fill="#29253a" />
				<circle cx="16" cy="13.5" r="4.25" fill="#e66539" />
				<path d="M14.25 13.5h3.5m-1.75-1.75v3.5" stroke="#fff4eb" strokeWidth="1.25" />
				<path d="M13 23h6v4h4v2H9v-2h4Z" fill={fill} stroke={line} />
				<rect x="2" y="21" width="9" height="9" rx="1.25" fill="#fff" stroke={line} />
				<path d="M4.5 27.5l4-4m-3 0h3v3" fill="none" stroke={line} strokeWidth="1.25" />
			</>
		),
		home: (
			<>
				<circle cx="16" cy="16" r="13" fill={fill} stroke={line} />
				<path d="M5 18h22M7 11h18m-9-7c-7 6-7 18 0 24 7-6 7-18 0-24Z" fill="none" stroke="#e8fdff" strokeWidth="1.5" />
				<path d="m10 9 6-2 3 4-6 5-4-2m13 4 4 2-4 5-4-3Z" fill="#79bd8f" />
			</>
		),
		github: (
			<>
				<path d="M4 4h20l5 5v19H4Z" fill={fill} stroke={line} />
				<path d="M7 7h15v7H7Z" fill="#23466a" />
				<path d="M8 17h17v8H8Z" fill="#f3fbff" />
				<path d="m11 18 3 2-3 3m5 0h6" fill="none" stroke={line} strokeWidth="1.4" />
			</>
		),
		start: (
			<>
				<circle cx="16" cy="16" r="14" fill={fill} stroke="#d5f5ff" />
				<ellipse cx="15" cy="9" rx="9" ry="4" fill="#fff" opacity=".23" />
				<path d="m8 9 7-2v8H8Z" fill="#fa856f" />
				<path d="m17 7 8 2v6h-8Z" fill="#9ce472" />
				<path d="M8 17h7v8l-7-2Z" fill="#81d6ff" />
				<path d="M17 17h8v6l-8 2Z" fill="#ffdb80" />
			</>
		),
		user: (
			<>
				<rect x="3" y="3" width="26" height="26" rx="4" fill={fill} stroke="#e9f6ff" />
				<circle cx="16" cy="12" r="5" fill="#f7dab2" />
				<path d="M7 26c0-5 4-8 9-8s9 3 9 8" fill="#2d5c8b" />
			</>
		),
		volume: (
			<>
				<path d="M5 12h6l7-6v20l-7-6H5Z" fill={fill} stroke={line} />
				<path d="M22 11q6 5 0 10m4-13q9 8 0 16" fill="none" stroke="#d9f1ff" strokeWidth="2" />
			</>
		),
		mute: (
			<>
				<path d="M5 12h6l7-6v20l-7-6H5Z" fill={fill} stroke={line} />
				<path d="m21 12 8 8m0-8-8 8" stroke="#ffd1c4" strokeWidth="2" />
			</>
		),
		wallpaper: (
			<>
				<rect x="3" y="6" width="26" height="20" rx="3" fill={fill} stroke={line} />
				<path d="m5 23 8-10 5 6 4-5 6 9Z" fill="#65ad78" />
				<circle cx="22" cy="11" r="2.3" fill="#fff2b5" />
			</>
		),
		lamp: (
			<>
				<circle cx="16" cy="15" r="7" fill="#ffe5a5" stroke="#a97530" />
				<path d="M12 22h8v5h-8ZM16 2v4M4 15h4m16 0h4" stroke="#fff1bf" strokeWidth="2" />
			</>
		),
		scan: (
			<>
				<rect x="3" y="6" width="26" height="20" rx="3" fill={fill} stroke={line} />
				<path d="M7 11h18M7 16h18M7 21h18" stroke={line} strokeWidth="2" />
			</>
		),
		focus: <path d="M4 12V4h8m8 0h8v8m0 8v8h-8m-8 0H4v-8" fill="none" stroke="#d9f1ff" strokeWidth="3" />,
	};
	return (
		<svg className="labos-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
			<defs>
				<linearGradient id={id} x2=".8" y2="1" gradientUnits="objectBoundingBox">
					<stop stopColor={gradient[0]} />
					<stop offset="1" stopColor={gradient[1]} />
				</linearGradient>
			</defs>
			{art[name]}
		</svg>
	);
}
