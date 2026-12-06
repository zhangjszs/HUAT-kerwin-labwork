import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { Blocks, type Block } from './Blocks';
import ContactShadows from './ContactShadows';
import CrtMonitorMesh from './CrtMonitorMesh';
import DeskDetails from './DeskDetails';
import RoomLighting from './RoomLighting';
import { useCrtMaterials, useTrafficMarquee } from './materials';
import { stationXs, worktopY } from './station-layout';

const wood: Block[] = [];
const steel: Block[] = [];
const partitions: Block[] = [];
const towerCases: Block[] = [];
const towerPanels: Block[] = [];
const curtains: Block[] = [];
const folds: Block[] = [];
const darkBits: Block[] = [];
const keys: Block[] = [];
const towerLeds: Block[] = [];
for (const x of stationXs) {
	const w = 5.8;
	const d = 4.6;
	wood.push([x, worktopY - 0.14, 0, w, 0.28, d]);
	for (const side of [-1, 1]) {
		partitions.push([x + side * (w / 2 - 0.1), -1.91, -0.45, 0.12, 1.7, 3.66]);
		steel.push([x + side * (w / 2 - 0.1), -1.03, -0.45, 0.15, 0.07, 3.7]);
		for (const z of [-1.86, 1.86]) steel.push([x + side * (w / 2 - 0.26), -4.52, z, 0.16, 2.96, 0.18]);
		steel.push([x + side * (w / 2 - 0.26), -5.52, 0, 0.13, 0.12, 3.8]);
	}
	steel.push([x, -3.17, 2.08, w - 0.48, 0.24, 0.12]);

	// Same pulled-out tray on every seat, with a shallower black membrane keyboard.
	partitions.push([x - 0.47, -3.24, 2.37, 3.38, 0.14, 1.05]);
	for (const dx of [-2.14, 1.2]) steel.push([x + dx, -3.14, 2.16, 0.07, 0.11, 1.2]);
	darkBits.push([x - 0.47, -3.12, 2.37, 2.86, 0.1, 0.82], [x + 1.84, worktopY + 0.01, 1.58, 0.72, 0.02, 0.77]);
	for (let row = 0; row < 4; row++) {
		for (let col = 0; col < 14; col++) {
			if (row === 3 && col >= 4 && col <= 8) continue;
			keys.push([x - 0.47 + (col - 6.5) * 0.187, -3.056, 2.1 + row * 0.17, 0.16, 0.028, 0.138]);
		}
	}
	keys.push([x - 0.565, -3.056, 2.61, 0.91, 0.028, 0.138]);

	const tx = x + 1.99;
	const ty = -6 + 2.35 / 2;
	const tz = 0.77;
	const face = tz + 1.75 / 2;
	towerCases.push([tx, ty, tz, 0.85, 2.35, 1.75]);
	towerPanels.push([tx, ty, face + 0.026, 0.68, 2.25, 0.054]);
	darkBits.push(
		[tx, ty + 0.88, face + 0.064, 0.56, 0.088, 0.025],
		[tx, ty + 0.68, face + 0.064, 0.56, 0.075, 0.025],
		[tx, ty + 0.48, face + 0.064, 0.57, 0.21, 0.025]
	);
	towerLeds.push([tx + 0.19, ty + 0.44, face + 0.081, 0.058, 0.037, 0.015]);
}

const stoolLegs: Block[] = [];
for (const dx of [-0.53, 0.53]) {
	for (const dz of [-0.5, 0.5]) stoolLegs.push([dx, -0.74, dz, 0.11, 1.45, 0.11]);
	stoolLegs.push([dx, -0.85, 0, 0.08, 0.08, 1.1]);
}
const seat: Block[] = [[0, 0, 0, 1.32, 0.15, 1.24]];
// The marquee fits between the left window and the rules board with no overlap from the side.
const marqueePosition = [-1.58, 3.78, -5.75] as const;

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

export default function LabRoomMesh({
	dark,
	statsLabel,
	popularLabel,
}: {
	dark: boolean;
	statsLabel: string;
	popularLabel: string;
}) {
	const maps = useCrtMaterials('room');
	const marquee = useTrafficMarquee(statsLabel, popularLabel);
	const invalidate = useThree((state) => state.invalidate);
	useEffect(() => {
		invalidate();
	}, [maps, dark, marquee, invalidate]);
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
			{/* The neighboring monitors share the exact 042 case, vent and swivel-base geometry. */}
			{stationXs
				.filter((x) => x !== 0)
				.map((x) => (
					<CrtMonitorMesh key={x} x={x} dark={dark} powered={x < 0} />
				))}
			{stationXs.map((x, i) => {
				const badge = [maps?.leftBadge, maps?.badge, maps?.rightBadge][i];
				return (
					<group key={x} position={[x, 0, 0]}>
						<mesh position={[-2.8, -1.26, 1.4]}>
							<planeGeometry args={[0.58, 0.19]} />
							<meshStandardMaterial key={badge ? 'texture' : 'solid'} color="#ffffff" map={badge} />
						</mesh>
						<mesh position={[2.27, worktopY + 0.006, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
							<circleGeometry args={[0.14, 18]} />
							<meshStandardMaterial color="#232729" />
						</mesh>
						<mesh position={[1.84, worktopY + 0.048, 1.58]} scale={[0.176, 0.082, 0.254]}>
							<sphereGeometry args={[1, 12, 8]} />
							<meshStandardMaterial color="#22262a" roughness={0.65} />
						</mesh>
						<group position={[-0.42, -4.53, 3.45]} rotation={[0, -0.19, 0]}>
							<Blocks boxes={seat} color="#4274aa" />
							<Blocks boxes={stoolLegs} color="#a1adad" />
						</group>
					</group>
				);
			})}
			<group position={[...marqueePosition]}>
				<mesh>
					<boxGeometry args={[9.44, 1.72, 0.22]} />
					<meshStandardMaterial color={dark ? '#211c22' : '#1d1b20'} roughness={0.8} />
				</mesh>
				<mesh position={[0, 0, 0.119]}>
					<planeGeometry args={[9.14, 1.52]} />
					<meshBasicMaterial
						key={marquee ? 'lit' : 'dark'}
						color={marquee ? '#ffffff' : '#24060a'}
						map={marquee}
						toneMapped={false}
					/>
				</mesh>
				{dark && <pointLight position={[0, -0.42, 0.61]} color="#ec3026" intensity={2.7} distance={3.5} decay={2} />}
			</group>
			<RoomLighting dark={dark} />
			<ContactShadows dark={dark} />
			<DeskDetails />
			<Blocks boxes={steel} color="#4c6059" />
			<Blocks boxes={darkBits} color="#36362f" />
			<Blocks boxes={keys} color={dark ? '#363d45' : '#464a50'} />
			<Blocks boxes={towerLeds} color="#4b96e8" emissive="#246fca" />
		</group>
	);
}
