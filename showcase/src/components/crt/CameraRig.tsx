import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef, type ComponentRef } from 'react';
import { Vector3 } from 'three';
import { crtScreen } from './station-layout';

export const roomCamera: [number, number, number] = [2.9, 1.55, 14.2];
export const roomFov = 52;
const roomTarget = new Vector3(0, -0.8, 0.3);
const seatTarget = new Vector3(0, crtScreen.centerY, crtScreen.centerZ);
const zoomThreshold = 6.4;
const safeDistance = 9.2;
const duration = 0.62;

export default function CameraRig({
	seated,
	sit,
	arrived,
}: {
	seated: boolean;
	sit: () => void;
	arrived: (atSeat: boolean) => void;
}) {
	const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
	const camera = useThree((state) => state.camera);
	const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
	const invalidate = useThree((state) => state.invalidate);
	const lastSeat = useRef(false);
	const wheelTarget = useThree((state) => state.events.connected || state.gl.domElement);
	const guard = useRef(0);
	const aim = useRef(roomTarget.clone());
	const returnPosition = useRef(new Vector3(...roomCamera));
	const travel = useRef<{
		elapsed: number;
		from: Vector3;
		to: Vector3;
		startAim: Vector3;
		endAim: Vector3;
	} | null>(null);

	useLayoutEffect(() => {
		const orbit = controls.current;
		if (!orbit || (seated === lastSeat.current && !seated)) return;
		if (seated && !lastSeat.current && !travel.current) {
			aim.current.copy(orbit.target);
			returnPosition.current.copy(camera.position).sub(roomTarget);
			returnPosition.current.setLength(Math.max(safeDistance, returnPosition.current.length())).add(roomTarget);
		}
		lastSeat.current = seated;
		orbit.enabled = false;
		const fit = Math.min(crtScreen.height, crtScreen.width / Math.max(0.1, aspect));
		const closeDistance = Math.max(0.38, (fit * 0.44) / Math.tan((roomFov * Math.PI) / 360));
		travel.current = {
			elapsed: 0,
			from: camera.position.clone(),
			to: seated ? new Vector3(0, crtScreen.centerY, crtScreen.centerZ + closeDistance) : returnPosition.current,
			startAim: aim.current.clone(),
			endAim: seated ? seatTarget : roomTarget,
		};
		invalidate();
	}, [camera, invalidate, aspect, seated]);

	useEffect(() => {
		function zoom(event: Event) {
			if (!(event instanceof WheelEvent) || event.deltaY >= 0 || event.ctrlKey) return;
			queueMicrotask(() => {
				if (
					controls.current?.enabled &&
					!lastSeat.current &&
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
		const t = Math.min(1, step.elapsed / duration);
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
		if (!seated && orbit) {
			guard.current = performance.now() + 380;
			orbit.target.copy(roomTarget);
			orbit.update();
			orbit.enabled = true;
		}
		travel.current = null;
		arrived(seated);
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
			maxDistance={17}
			minAzimuthAngle={-0.99}
			maxAzimuthAngle={0.99}
			minPolarAngle={0.98}
			maxPolarAngle={1.48}
		/>
	);
}
