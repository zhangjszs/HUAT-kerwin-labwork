import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import { Vector3 } from 'three';
import CrtMonitorMesh, { powerPosition, screen } from './CrtMonitorMesh';
import CameraRig, { deskCamera } from './CameraRig';
import { screenMatrix } from './projection';

export type SceneProps = {
	stage: RefObject<HTMLDivElement | null>;
	surface: RefObject<HTMLDivElement | null>;
	closeUp: boolean;
	arrive: () => void;
	button: RefObject<HTMLButtonElement | null>;
	dark: boolean;
	powered: boolean;
	ready: () => void;
	fail: () => void;
};

const corners = [
	new Vector3(-screen.width / 2, screen.centerY + screen.height / 2, screen.z),
	new Vector3(screen.width / 2, screen.centerY + screen.height / 2, screen.z),
	new Vector3(screen.width / 2, screen.centerY - screen.height / 2, screen.z),
	new Vector3(-screen.width / 2, screen.centerY - screen.height / 2, screen.z),
] as const;
const power = new Vector3(...powerPosition);

function ScreenSync({ surface, button, ready }: SceneProps) {
	const sent = useRef(false);
	const vector = useRef(new Vector3());
	useFrame(({ camera, size }) => {
		function project(point: Vector3) {
			const { x, y } = vector.current.copy(point).project(camera);
			return { x: ((x + 1) / 2) * size.width, y: ((1 - y) / 2) * size.height };
		}
		const matrix = screenMatrix(
			[project(corners[0]), project(corners[1]), project(corners[2]), project(corners[3])],
			920,
			690
		);
		if (!matrix || !surface.current) return;
		surface.current.style.setProperty('--crt-projection', matrix);
		const center = project(power);
		button.current?.style.setProperty('left', `${center.x}px`);
		button.current?.style.setProperty('top', `${center.y}px`);
		if (!sent.current) {
			sent.current = true;
			ready();
		}
	});
	return null;
}

export default function CrtScene(props: SceneProps) {
	const loss = useRef<(() => void) | undefined>(undefined);
	useEffect(() => () => loss.current?.(), []);
	return (
		<Canvas
			aria-hidden="true"
			frameloop="demand"
			camera={{ position: deskCamera, fov: 35, near: 0.1, far: 43 }}
			dpr={[1, 1.5]}
			gl={{ antialias: true, powerPreference: 'low-power', alpha: false }}
			fallback={null}
			onCreated={({ gl }) => {
				const canvas = gl.domElement;
				canvas.addEventListener('webglcontextlost', props.fail, { once: true });
				loss.current = () => canvas.removeEventListener('webglcontextlost', props.fail);
			}}
		>
			<color attach="background" args={[props.dark ? '#0b1725' : '#c6baaa']} />
			<fog attach="fog" args={[props.dark ? '#0b1725' : '#c6baaa', 16, 30]} />
			<CrtMonitorMesh dark={props.dark} powered={props.powered} />
			<CameraRig stage={props.stage} closeUp={props.closeUp} arrive={props.arrive} />
			<ScreenSync {...props} />
		</Canvas>
	);
}
