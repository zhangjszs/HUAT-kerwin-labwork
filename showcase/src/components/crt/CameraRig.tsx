import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, type RefObject } from 'react';
import { Vector3 } from 'three';

export const deskCamera: [number, number, number] = [2.85, 1.63, 11.75];
const deskTarget = new Vector3(0, -0.22, 0);
const focusTarget = new Vector3(0, 0.36, 1.3);
const focusCamera = new Vector3(0, 0.36, 6.7);
const distanceEpsilon = 0.012;

export default function CameraRig({
	stage,
	closeUp,
	arrive,
}: {
	stage: RefObject<HTMLDivElement | null>;
	closeUp: boolean;
	arrive: () => void;
}) {
	const invalidate = useThree((state) => state.invalidate);
	const offset = useRef({ x: 0, y: 0 });
	const look = useRef(deskTarget.clone());
	const target = useRef(new Vector3());
	const notified = useRef(false);
	useEffect(() => {
		notified.current = false;
		invalidate();
	}, [closeUp, invalidate]);
	useEffect(() => {
		const element = stage.current;
		if (!element) return;
		function move(e: PointerEvent) {
			if (!element || e.pointerType !== 'mouse' || e.buttons) return;
			const rect = element.getBoundingClientRect();
			if (!rect.width || !rect.height) return;
			offset.current = {
				x: ((e.clientX - rect.left) / rect.width - 0.5) * 0.43,
				y: (0.5 - (e.clientY - rect.top) / rect.height) * 0.25,
			};
			invalidate();
		}
		function leave() {
			offset.current = { x: 0, y: 0 };
			invalidate();
		}
		element.addEventListener('pointermove', move);
		element.addEventListener('pointerleave', leave);
		return () => {
			element.removeEventListener('pointermove', move);
			element.removeEventListener('pointerleave', leave);
		};
	}, [invalidate, stage]);
	useFrame(({ camera }, delta) => {
		if (closeUp) target.current.copy(focusCamera);
		else target.current.set(deskCamera[0] + offset.current.x, deskCamera[1] + offset.current.y, deskCamera[2]);
		const at = closeUp ? focusTarget : deskTarget;
		const distance = camera.position.distanceTo(target.current);
		const blend = 1 - Math.exp(-14 * Math.max(0.008, Math.min(delta, 0.047)));
		if (distance > distanceEpsilon || look.current.distanceTo(at) > distanceEpsilon) {
			camera.position.lerp(target.current, blend);
			look.current.lerp(at, blend);
			invalidate();
		} else {
			camera.position.copy(target.current);
			look.current.copy(at);
			if (closeUp && !notified.current) {
				notified.current = true;
				arrive();
			}
		}
		camera.lookAt(look.current);
		camera.updateMatrixWorld();
	}, -1);
	return null;
}
