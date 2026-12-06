import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useEffect, useRef } from 'react';
import { InstancedMesh, Matrix4, type Texture } from 'three';
import { useCrtMaterials } from './materials';

type Block = [x: number, y: number, z: number, w: number, h: number, d: number];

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

const stations = [
	[-7.9, -1.8],
	[7.9, -1.8],
	[-8.7, 7.6],
	[8.7, 7.6],
];
const wood: Block[] = [[0, -2.9, 0, 7.9, 0.28, 5.6]];
const steel: Block[] = [];
const furniture: Block[] = [];
const partitions: Block[] = [];
const towerCases: Block[] = [];
const towerPanels: Block[] = [];
const curtains: Block[] = [];
const folds: Block[] = [];
const plastic: Block[] = [];
const graphics: Block[] = [];
const darkBits: Block[] = [];
const keys: Block[] = [];
const towerLeds: Block[] = [];
const emit: Block[] = [];
for (const [x, z] of [[0, 0], ...stations]) {
	const main = x === 0;
	const w = main ? 7.9 : 5.4;
	if (!main) wood.push([x, -2.9, z, w, 0.28, 4.6]);
	for (const side of [-1, 1]) {
		partitions.push([x + side * (w / 2 - 0.09), -1.91, z - 0.41, 0.1, 1.7, main ? 4.54 : 3.58]);
		steel.push([x + side * (w / 2 - 0.09), -1.065, z - 0.41, 0.13, 0.08, main ? 4.62 : 3.66]);
		steel.push(
			[x + side * (w / 2 - 0.26), -4.43, z - 1.86, 0.16, 2.9, 0.18],
			[x + side * (w / 2 - 0.26), -4.43, z + 1.86, 0.16, 2.9, 0.18],
			[x + side * (w / 2 - 0.26), -5.52, z, 0.13, 0.12, 3.8]
		);
	}
	steel.push([x, -3.17, z + 2.08, w - 0.48, 0.24, 0.12]);
	// Stools sit on the viewer's side of the desks; the main aisle stays clear.
	if (!main) {
		for (const u of [-0.65, 0.65]) {
			for (const v of [-0.48, 0.48]) steel.push([x + u, -5.21, z + 3.21 + v, 0.11, 1.53, 0.11]);
			steel.push([x + u, -4.2, z + 3.75, 0.1, 1.55, 0.11]);
		}
		furniture.push([x, -4.44, z + 3.21, 1.52, 0.16, 1.16], [x, -3.49, z + 3.75, 1.4, 0.46, 0.14]);
		plastic.push(
			[x - 0.43, -1.48, z - 0.45, 2.54, 2.03, 1.8],
			[x - 0.43, -2.57, z - 0.42, 1.36, 0.35, 1.22],
			[x - 0.41, -2.71, z + 1.41, 1.88, 0.1, 0.62]
		);
		darkBits.push([x - 0.43, -1.35, z + 0.46, 2.18, 1.63, 0.04]);
		graphics.push([x - 0.43, -1.35, z + 0.486, 1.99, 1.44, 0.012]);
		emit.push([x + 0.53, -2.345, z + 0.48, 0.065, 0.04, 0.012]);
	}
}
// The tray is shown pulled out, with the keyboard below the desktop edge.
partitions.push([0, -3.24, 3.12, 3.68, 0.14, 2.04]);
steel.push([-1.84, -3.14, 2.75, 0.07, 0.11, 1.66], [1.84, -3.14, 2.75, 0.07, 0.11, 1.66]);
darkBits.push([0, -3.1, 3.43, 3.36, 0.13, 0.96], [2.22, -2.751, 2.1, 0.85, 0.02, 0.95]);

// The blue seat and powder-coated steel legs share the angled stool frame.
const stoolLegs: Block[] = [];
for (const dx of [-0.57, 0.57]) {
	for (const dz of [-0.5, 0.5]) stoolLegs.push([dx, -0.73, dz, 0.11, 1.34, 0.11]);
	stoolLegs.push([dx, -0.83, 0, 0.075, 0.085, 1.14]);
}
for (const [x, z] of [[0, 0], ...stations]) {
	const main = x === 0;
	const offset = main ? 2.84 : 1.66;
	const front = z + (main ? 2.21 : 1.14);
	const center = x + offset;
	const width = main ? 1.05 : 0.75;
	towerCases.push([center, -4.65, front - 0.81, width, 2.52, 1.78]);
	towerPanels.push([center, -4.65, front + 0.086, width - 0.12, 2.36, 0.058]);
	darkBits.push(
		[center, -3.67, front + 0.124, width - 0.23, 0.09, 0.025],
		[center, -3.88, front + 0.124, width - 0.23, 0.075, 0.025],
		[center, -4.08, front + 0.124, width - 0.22, 0.235, 0.025]
	);
	towerLeds.push([center + 0.19, -4.13, front + 0.151, 0.058, 0.037, 0.015]);
}
for (let row = 0; row < 4; row++) {
	for (let col = 0; col < 14; col++) {
		if (row === 3 && col >= 4 && col <= 8) continue;
		keys.push([(col - 6.5) * 0.226, -3.018, 3.15 + row * 0.192, 0.19, 0.048, 0.151]);
	}
}
keys.push([-0.106, -3.018, 3.726, 1.09, 0.048, 0.151]);

const walls: Block[] = [
	[0, 2, -6.1, 36.2, 16, 0.2],
	[0, 10.05, 8, 36.2, 0.12, 28],
	[-18.06, 2, 8, 0.12, 16, 28],
	[18.06, 2, 8, 0.12, 16, 28],
];
const dado: Block[] = [
	[0, -4.32, -5.98, 36.2, 3.32, 0.06],
	[-17.97, -4.32, 8, 0.06, 3.32, 28],
	[17.97, -4.32, 8, 0.06, 3.32, 28],
];
const frames: Block[] = [
	[7.25, 4.82, -5.91, 7.98, 2.62, 0.1],
	[-10.85, 3.52, -5.91, 7.76, 5.5, 0.12],
];
const panes: Block[] = [];
const windowRails: Block[] = [];
panes.push([-10.85, 3.52, -5.837, 7.61, 5.27, 0.025]);
windowRails.push(
	[-10.85, 3.52, -5.788, 7.59, 0.1, 0.09],
	[-10.85, 3.52, -5.788, 0.11, 5.27, 0.09],
	[-10.85, 6.37, -5.69, 8.18, 0.105, 0.12],
	[-10.85, 0.74, -5.71, 7.83, 0.135, 0.45]
);
for (const direction of [-1, 1]) {
	const edge = -10.85 + direction * 3.07;
	curtains.push([edge, 3.58, -5.66, 1.95, 5.54, 0.11]);
	for (let f = -3; f <= 3; f++) folds.push([edge + f * 0.27, 3.58, -5.59, 0.12, 5.5, 0.1]);
}
for (const side of [-1, 1]) {
	for (const z of [-1.7, 6.4, 14.5]) {
		const x = side * 17.92;
		for (const direction of [-1, 1]) {
			const edge = z + direction * 2.64;
			curtains.push([x - side * 0.2, 2.15, edge, 0.11, 4.92, 1.29]);
			for (let f = -2; f <= 2; f++) folds.push([x - side * 0.27, 2.15, edge + f * 0.25, 0.11, 4.86, 0.12]);
		}
		frames.push([x, 2.15, z, 0.12, 5.12, 6.62]);
		panes.push([x - side * 0.072, 2.15, z, 0.025, 4.76, 6.16]);
		windowRails.push(
			[x - side * 0.12, 2.15, z, 0.09, 4.78, 0.084],
			[x - side * 0.12, 2.15, z, 0.09, 0.085, 6.18],
			[x - side * 0.21, -0.416, z, 0.58, 0.135, 6.72]
		);
	}
}
const housings: Block[] = [];
const tubes: Block[] = [];
for (const x of [-9, 0, 9]) {
	for (const z of [-3, 3, 10]) {
		housings.push([x, 9.85, z, 0.7, 0.28, 3.4]);
		for (const dx of [-0.18, 0.18]) tubes.push([x + dx, 9.68, z, 0.13, 0.08, 3.16]);
	}
}

export default function LabRoomMesh({ dark, powered }: { dark: boolean; powered: boolean }) {
	const maps = useCrtMaterials('room');
	const invalidate = useThree((state) => state.invalidate);
	useEffect(() => {
		invalidate();
	}, [maps, dark, powered, invalidate]);
	return (
		<group>
			<Blocks boxes={[[0, -6.05, 8, 36.2, 0.1, 28]]} color={dark ? '#96968d' : '#bbb5a8'} map={maps?.tile} />
			<Blocks boxes={walls} color={dark ? '#969d93' : '#e8e0c9'} />
			<Blocks boxes={dado} color={dark ? '#607e75' : '#88a294'} />
			<Blocks boxes={frames} color="#786951" />
			<Blocks boxes={panes} color={dark ? '#63819c' : '#aacee0'} emissive={dark ? '#182f4d' : '#8faabf'} />
			<Blocks boxes={windowRails} color="#a8a69a" />
			<mesh position={[7.25, 4.82, -5.844]}>
				<planeGeometry args={[7.8, 2.44]} />
				<meshStandardMaterial
					key={maps?.board ? 'texture' : 'solid'}
					color={maps?.board ? '#ffffff' : '#21558a'}
					map={maps?.board}
					roughness={0.91}
				/>
			</mesh>
			<Blocks boxes={housings} color="#bcbcb0" />
			<Blocks boxes={tubes} color={dark ? '#c4d0ce' : '#fffae3'} emissive={dark ? undefined : '#e3f3ff'} />
			<Blocks boxes={wood} color={dark ? '#828c8a' : '#bac5c2'} />
			<Blocks boxes={partitions} color={dark ? '#577d7b' : '#82aaa7'} />
			<Blocks boxes={towerCases} color="#272b31" />
			<Blocks boxes={towerPanels} color="#aaaeb2" />
			<Blocks boxes={curtains} color={dark ? '#294974' : '#31578c'} />
			<Blocks boxes={folds} color={dark ? '#3b5a86' : '#416ba3'} />
			<mesh position={[-3.78, -1.29, 1.908]}>
				<planeGeometry args={[0.68, 0.22]} />
				<meshStandardMaterial key={maps?.badge ? 'texture' : 'solid'} color="#ffffff" map={maps?.badge} />
			</mesh>
			{(
				[
					[-8.97, maps?.leftBadge],
					[6.83, maps?.rightBadge],
				] as const
			).map(([x, map]) => (
				<mesh key={x} position={[x, -2.874, 0.516]}>
					<planeGeometry args={[0.58, 0.19]} />
					<meshStandardMaterial key={map ? 'texture' : 'solid'} color="#ffffff" map={map} />
				</mesh>
			))}
			<mesh position={[2.93, -2.754, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
				<circleGeometry args={[0.188, 20]} />
				<meshStandardMaterial color="#15181a" />
			</mesh>
			<mesh position={[2.93, -2.75, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
				<ringGeometry args={[0.122, 0.188, 20]} />
				<meshStandardMaterial color="#3a3d3c" />
			</mesh>
			<mesh position={[2.22, -2.681, 2.1]} scale={[0.23, 0.114, 0.335]}>
				<sphereGeometry args={[1, 12, 8]} />
				<meshStandardMaterial color="#22262a" roughness={0.65} />
			</mesh>
			<group position={[-1.12, -4.59, 4.53]} rotation={[0, -0.19, 0]}>
				<Blocks boxes={[[0, 0, 0, 1.46, 0.15, 1.32]]} color="#4274aa" />
				<Blocks boxes={stoolLegs} color="#a1adad" />
			</group>
			<Blocks boxes={steel} color="#4c6059" />
			<Blocks boxes={furniture} color={dark ? '#365985' : '#4674a9'} />
			<Blocks boxes={plastic} color={dark ? '#aa9e7c' : '#ded0af'} />
			<Blocks boxes={darkBits} color="#36362f" />
			<Blocks boxes={graphics} color={dark ? '#192b32' : '#394e53'} />
			<Blocks boxes={keys} color={dark ? '#363d45' : '#464a50'} />
			<Blocks boxes={emit} color="#508459" emissive={powered ? '#499644' : undefined} />
			<Blocks boxes={towerLeds} color="#4b96e8" emissive="#246fca" />
		</group>
	);
}
