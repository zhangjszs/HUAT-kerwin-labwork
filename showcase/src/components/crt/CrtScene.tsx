import { Canvas } from '@react-three/fiber';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import type { Locale } from '../win7/model';
import CrtMonitorMesh from './CrtMonitorMesh';
import LabRoomMesh from './LabRoomMesh';
import CurvedScreen from './CurvedScreen';
import { getStatsSnapshot, subscribeStats } from '../../lib/stats-client';
import CameraRig from './CameraRig';
import { roomCamera, roomFov } from './room-framing';

const ignorePreviewAction = () => {};
export type SceneProps = {
	manifest: LabworkManifest;
	lang: Locale;
	wallpaper: 'harmony' | 'bliss';
	scan: boolean;
	seated: boolean;
	resetRevision: number;
	sit: () => void;
	dark: boolean;
	powered: boolean;
	togglePower: () => void;
	ready: () => void;
	fail: () => void;
	arrived: (atSeat: boolean) => void;
	interactive: boolean;
};

export default function CrtScene(props: SceneProps) {
	const cleanup = useRef<(() => void) | undefined>(undefined);
	useEffect(() => () => cleanup.current?.(), []);
	const stats = useSyncExternalStore(subscribeStats, getStatsSnapshot, getStatsSnapshot);
	const en = props.lang === 'en';
	const fmt = new Intl.NumberFormat(en ? 'en' : 'zh-CN');
	const path = stats.topPages.find((entry) =>
		[...props.manifest.projects, ...props.manifest.articles].some((item) => item.url === entry.path)
	)?.path;
	const top = [...props.manifest.projects, ...props.manifest.articles].find((item) => item.url === path)?.title;
	const scope = stats.mode === 'local' ? (en ? 'LOCAL' : '本地') : en ? 'SITE' : '全站';
	const statsLabel = en
		? `HUAT CS-LAB · ${scope} ${fmt.format(stats.totalViews)} · TODAY ${fmt.format(stats.todayViews)}`
		: `HUAT CS-LAB · ${scope}访问 ${fmt.format(stats.totalViews)} · 今日 ${fmt.format(stats.todayViews)}`;
	const popularLabel = en ? `TOP COURSE: ${top ?? 'NO DATA'}` : `热门课程：${top ?? '暂无数据'}`;
	return (
		<Canvas
			aria-hidden="true"
			frameloop="demand"
			camera={{ position: roomCamera, fov: roomFov, near: 0.14, far: 47 }}
			dpr={[1, 1.35]}
			gl={{ antialias: true, powerPreference: 'low-power', alpha: false }}
			fallback={null}
			onCreated={({ gl }) => {
				const canvas = gl.domElement;
				canvas.addEventListener('webglcontextlost', props.fail, { once: true });
				cleanup.current = () => canvas.removeEventListener('webglcontextlost', props.fail);
			}}
		>
			<color attach="background" args={[props.dark ? '#142232' : '#c2d5e6']} />
			<fog attach="fog" args={[props.dark ? '#101d2b' : '#b8cde0', 19, 43]} />
			<hemisphereLight args={[props.dark ? '#a9caef' : '#e6f3ff', '#555a66', props.dark ? 0.48 : 1.35]} />
			<directionalLight position={[-10, 4, 6]} color="#a9d6ff" intensity={props.dark ? 0.34 : 1.6} />
			<directionalLight position={[6, 9, 3]} color="#f7fbff" intensity={props.dark ? 0 : 2.1} />
			<pointLight
				position={[0, -1.2, 1.95]}
				color="#70def0"
				intensity={props.powered ? (props.dark ? 6.5 : 2.5) : 0}
				distance={8}
				decay={2}
			/>
			<LabRoomMesh dark={props.dark} statsLabel={statsLabel} popularLabel={popularLabel} />
			<CrtMonitorMesh
				dark={props.dark}
				powered={props.powered}
				togglePower={props.interactive ? props.togglePower : ignorePreviewAction}
			/>
			<CurvedScreen
				manifest={props.manifest}
				lang={props.lang}
				wallpaper={props.wallpaper}
				scan={props.scan}
				powered={props.powered}
				seated={false}
				sit={props.interactive ? props.sit : ignorePreviewAction}
				ready={props.ready}
				action={ignorePreviewAction}
			/>
			<CameraRig seated={props.seated} resetRevision={props.resetRevision} sit={props.sit} arrived={props.arrived} />
		</Canvas>
	);
}
