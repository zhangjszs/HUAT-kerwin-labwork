import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef, type ComponentRef } from 'react';
import { Vector3 } from 'three';

export const roomCamera: [number, number, number] = [3.8, 2.05, 14.5];
const roomTarget = new Vector3(0, -0.72, 0);
const seatCamera = new Vector3(0, 0.45, 7.6);
const seatTarget = new Vector3(0, 0.38, 1.65);
const epsilon = 0.009;

export default function CameraRig({ seated }: { seated: boolean }) {
	const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
	const camera = useThree((state) => state.camera);
	const invalidate = useThree((state) => state.invalidate);
	const moving = useRef(false);
	const previousSeat = useRef(false);
	const orbitPosition = useRef(new Vector3(...roomCamera));
	const orbitTarget = useRef(roomTarget.clone());
	const aim = useRef(roomTarget.clone());

	useLayoutEffect(() => {
		const orbit = controls.current;
		if (!orbit) return;
		if (seated && !previousSeat.current && !moving.current) {
			orbitPosition.current.copy(camera.position);
			orbitTarget.current.copy(orbit.target);
			aim.current.copy(orbit.target);
		}
		if (seated === previousSeat.current) return;
		previousSeat.current = seated;
		orbit.enabled = false;
		moving.current = true;
		invalidate();
	}, [camera, invalidate, seated]);

	useFrame((_, delta) => {
		if (!moving.current) return;
		const end = seated ? seatCamera : orbitPosition.current;
		const target = seated ? seatTarget : orbitTarget.current;
		const blend = 1 - Math.exp(-12 * Math.min(0.045, Math.max(0.009, delta)));
		if (camera.position.distanceTo(end) < epsilon && aim.current.distanceTo(target) < epsilon) {
			camera.position.copy(end);
			aim.current.copy(target);
			moving.current = false;
			const orbit = controls.current;
			if (orbit && !seated) {
				orbit.target.copy(orbitTarget.current);
				orbit.enabled = true;
				orbit.update();
			}
		} else {
			camera.position.lerp(end, blend);
			aim.current.lerp(target, blend);
			invalidate();
		}
		camera.lookAt(aim.current);
		camera.updateMatrixWorld();
	}, -1);

	return (
		<OrbitControls
			ref={controls}
			target={roomTarget}
			enableDamping
			dampingFactor={0.12}
			enablePan={false}
			rotateSpeed={0.62}
			zoomSpeed={0.67}
			minDistance={9.3}
			maxDistance={17}
			minAzimuthAngle={-0.99}
			maxAzimuthAngle={0.99}
			minPolarAngle={1.03}
			maxPolarAngle={1.47}
		/>
	);
}
