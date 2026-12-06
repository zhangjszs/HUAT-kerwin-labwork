import { Canvas } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import type { Locale } from '../win7/model';
import CrtMonitorMesh from './CrtMonitorMesh';
import LabRoomMesh from './LabRoomMesh';
import CurvedScreen from './CurvedScreen';
import CameraRig, { roomCamera } from './CameraRig';

export type RoomAction = { type: 'read'; url: string; title: string } | { type: 'external'; url: string };
export type SceneProps = {
	manifest: LabworkManifest;
	lang: Locale;
	wallpaper: 'harmony' | 'bliss';
	scan: boolean;
	seated: boolean;
	sit: () => void;
	dark: boolean;
	powered: boolean;
	togglePower: () => void;
	ready: () => void;
	fail: () => void;
	action: (action: RoomAction) => void;
};

export default function CrtScene(props: SceneProps) {
	const cleanup = useRef<(() => void) | undefined>(undefined);
	useEffect(() => () => cleanup.current?.(), []);
	return (
		<Canvas
			aria-hidden="true"
			frameloop="demand"
			camera={{ position: roomCamera, fov: 46, near: 0.14, far: 47 }}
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
				position={[0, -0.55, 2.8]}
				color="#70def0"
				intensity={props.powered ? (props.dark ? 6.5 : 2.5) : 0}
				distance={8}
				decay={2}
			/>
			<LabRoomMesh dark={props.dark} powered={props.powered} />
			<CrtMonitorMesh dark={props.dark} powered={props.powered} togglePower={props.togglePower} />
			<CurvedScreen
				manifest={props.manifest}
				lang={props.lang}
				wallpaper={props.wallpaper}
				scan={props.scan}
				powered={props.powered}
				seated={props.seated}
				sit={props.sit}
				ready={props.ready}
				action={props.action}
			/>
			<CameraRig seated={props.seated} />
		</Canvas>
	);
}
