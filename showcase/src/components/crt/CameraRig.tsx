import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import { crtScreen } from './station-layout';
import { frameRoom, maxOrbitDistance, roomTarget } from './room-framing';

const seatTarget = new Vector3(0, crtScreen.centerY, crtScreen.centerZ);
const zoomThreshold = 6.4;
const safeDistance = 9.2;

type Journey = {
	kind: 'seat' | 'back' | 'reset';
	elapsed: number;
	from: Vector3;
	to: Vector3;
	startAim: Vector3;
	endAim: Vector3;
};

export default function CameraRig({
	seated,
	resetRevision,
	sit,
	arrived,
}: {
	seated: boolean;
	resetRevision: number;
	sit: () => void;
	arrived: (atSeat: boolean) => void;
}) {
	const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
	const camera = useThree((state) => state.camera);
	const width = useThree((state) => state.size.width);
	const height = useThree((state) => state.size.height);
	const aspect = Math.max(1, width) / Math.max(1, height);
	const home = useMemo(() => frameRoom(aspect), [aspect]);
	const invalidate = useThree((state) => state.invalidate);
	const wheelTarget = useThree((state) => state.events.connected || state.gl.domElement);
	const previous = useRef<{ seated: boolean; resetRevision: number; position: Vector3 } | null>(null);
	const guard = useRef(0);
	const aim = useRef(roomTarget.clone());
	const returnPosition = useRef<Vector3 | null>(null);
	const travel = useRef<Journey | null>(null);

	useLayoutEffect(() => {
		const orbit = controls.current;
		if (!orbit || !(camera instanceof PerspectiveCamera)) return;
		const past = previous.current;
		previous.current = { seated, resetRevision, position: home.position };
		const wasHome = !past || camera.position.distanceTo(past.position) < 0.05;
		camera.fov = home.fov;
		camera.updateProjectionMatrix();

		let next: Journey['kind'] | undefined;
		if (seated) {
			if (!past?.seated) {
				if (!travel.current) aim.current.copy(orbit.target);
				if (wasHome || travel.current?.kind === 'reset') returnPosition.current = null;
				else {
					const offset = camera.position.clone().sub(roomTarget);
					returnPosition.current = offset.setLength(Math.max(safeDistance, offset.length())).add(roomTarget);
				}
			}
			if (!past?.seated || past.position !== home.position) next = 'seat';
		} else if (past?.seated || travel.current?.kind === 'back') next = 'back';
		else if ((past && past.resetRevision !== resetRevision) || travel.current?.kind === 'reset') next = 'reset';
		else if (wasHome) {
			camera.position.copy(home.position);
			aim.current.copy(roomTarget);
			orbit.target.copy(roomTarget);
			orbit.update();
		}

		if (next) {
			const fit = Math.min(crtScreen.height, crtScreen.width / Math.max(0.1, aspect));
			const close = Math.max(0.38, (fit * 0.44) / Math.tan((home.fov * Math.PI) / 360));
			if (!travel.current && past && !past.seated) aim.current.copy(orbit.target);
			travel.current = {
				kind: next,
				elapsed: 0,
				from: camera.position.clone(),
				to:
					next === 'seat'
						? new Vector3(0, crtScreen.centerY, crtScreen.centerZ + close)
						: (next === 'back' && returnPosition.current) || home.position,
				startAim: aim.current.clone(),
				endAim: next === 'seat' ? seatTarget : roomTarget,
			};
			orbit.enabled = false;
		}
		invalidate();
	}, [camera, invalidate, aspect, home, seated, resetRevision]);

	useEffect(() => {
		function zoom(event: Event) {
			if (!(event instanceof WheelEvent) || event.deltaY >= 0 || event.ctrlKey) return;
			queueMicrotask(() => {
				if (
					controls.current?.enabled &&
					!previous.current?.seated &&
					!travel.current &&
					performance.now() > guard.current &&
					camera.position.distanceTo(roomTarget) <= zoomThreshold
				)
					sit();
			});
		}
		wheelTarget.addEventListener('wheel', zoom, { passive: true });
		return () => wheelTarget.removeEventListener('wheel', zoom);
	}, [camera, sit, wheelTarget]);

	useFrame((_, delta) => {
		const step = travel.current;
		if (!step) return;
		step.elapsed += Math.min(0.032, Math.max(0.008, delta));
		const t = Math.min(1, step.elapsed / (step.kind === 'reset' ? 0.36 : 0.62));
		const ease = t * t * (3 - 2 * t);
		camera.position.lerpVectors(step.from, step.to, ease);
		aim.current.lerpVectors(step.startAim, step.endAim, ease);
		camera.lookAt(aim.current);
		camera.updateMatrixWorld();
		if (t < 1) {
			invalidate();
			return;
		}
		const orbit = controls.current;
		if (step.kind !== 'seat' && orbit) {
			guard.current = performance.now() + 380;
			// Drain leftover drag inertia before restoring the exact saved pose.
			orbit.enableDamping = false;
			orbit.target.copy(roomTarget);
			orbit.update();
			camera.position.copy(step.to);
			orbit.update();
			orbit.enableDamping = true;
			orbit.enabled = true;
		}
		travel.current = null;
		if (step.kind !== 'reset') arrived(step.kind === 'seat');
	}, -1);

	return (
		<OrbitControls
			ref={controls}
			target={roomTarget}
			enableDamping
			dampingFactor={0.12}
			enablePan={false}
			rotateSpeed={0.62}
			zoomSpeed={1.3}
			minDistance={5.2}
			maxDistance={maxOrbitDistance}
			minAzimuthAngle={-0.99}
			maxAzimuthAngle={0.99}
			minPolarAngle={0.98}
			maxPolarAngle={1.48}
		/>
	);
}
