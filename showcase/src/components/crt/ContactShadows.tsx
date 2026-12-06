import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import { InstancedMesh, Matrix4 } from 'three';
import { useContactShadow } from './materials';
import { monitorZ, stationXs, worktopY } from './station-layout';

const floor = -6;
const lift = 0.004;
type Contact = [x: number, y: number, z: number, width: number, depth: number, yaw?: number];
const contacts: Contact[] = [];

for (const x of stationXs) {
	contacts.push(
		[x, worktopY, monitorZ - 0.058, 2.2, 1.58], // swivel base
		[x - 0.47, -3.17, 2.37, 3.76, 1.06], // keyboard, on the tray
		[x + 1.84, worktopY, 1.58, 1.0, 1.0], // mouse mat
		[x + 1.99, floor, 0.77, 1.64, 2.78], // tower
		[x - 0.42, floor, 3.45, 1.68, 1.61, -0.19] // stool footprint
	);
	for (const side of [-1, 1]) {
		for (const z of [-1.86, 1.86]) contacts.push([x + side * 2.64, floor, z, 0.61, 0.68]);
	}
	for (const dx of [-0.53, 0.53]) {
		for (const dz of [-0.5, 0.5]) {
			const a = -0.19;
			contacts.push([
				x - 0.42 + dx * Math.cos(a) + dz * Math.sin(a),
				floor,
				3.45 - dx * Math.sin(a) + dz * Math.cos(a),
				0.43,
				0.43,
			]);
		}
	}
}

export default function ContactShadows({ dark }: { dark: boolean }) {
	const ref = useRef<InstancedMesh>(null);
	const map = useContactShadow();
	const invalidate = useThree((state) => state.invalidate);
	useLayoutEffect(() => {
		const mesh = ref.current;
		if (!mesh || !map) return;
		const flat = new Matrix4().makeRotationX(-Math.PI / 2);
		const rotate = new Matrix4();
		const size = new Matrix4();
		const matrix = new Matrix4();
		contacts.forEach(([x, y, z, w, d, yaw = 0], index) => {
			matrix.multiplyMatrices(rotate.makeRotationY(yaw), flat);
			matrix.multiply(size.makeScale(w, d, 1)).setPosition(x, y + lift, z);
			mesh.setMatrixAt(index, matrix);
		});
		mesh.instanceMatrix.needsUpdate = true;
		mesh.computeBoundingSphere();
		invalidate();
	}, [invalidate, map, dark]);
	if (!map) return null;
	return (
		<instancedMesh ref={ref} args={[undefined, undefined, contacts.length]}>
			<planeGeometry />
			<meshBasicMaterial map={map} transparent depthWrite={false} opacity={dark ? 0.71 : 0.98} toneMapped={false} />
		</instancedMesh>
	);
}
