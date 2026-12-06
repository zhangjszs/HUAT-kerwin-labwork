import { useLayoutEffect, useRef } from 'react';
import { InstancedMesh, Matrix4, type Texture } from 'three';

export type Block = [x: number, y: number, z: number, w: number, h: number, d: number];

export function Blocks({
	boxes,
	color,
	map,
	emissive,
}: {
	boxes: Block[];
	color: string;
	map?: Texture | null;
	emissive?: string;
}) {
	const ref = useRef<InstancedMesh>(null);
	useLayoutEffect(() => {
		const mesh = ref.current;
		if (!mesh) return;
		const matrix = new Matrix4();
		boxes.forEach(([x, y, z, w, h, d], i) => {
			matrix.makeScale(w, h, d).setPosition(x, y, z);
			mesh.setMatrixAt(i, matrix);
		});
		mesh.instanceMatrix.needsUpdate = true;
		mesh.computeBoundingSphere();
	}, [boxes]);
	return (
		<instancedMesh ref={ref} args={[undefined, undefined, boxes.length]}>
			<boxGeometry />
			<meshStandardMaterial
				key={map ? 'texture' : 'solid'}
				color={color}
				map={map}
				roughness={0.78}
				emissive={emissive}
				emissiveIntensity={emissive ? 0.7 : 0}
			/>
		</instancedMesh>
	);
}
