import { RoundedBox } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { Blocks } from './Blocks';
import { useCrtMaterials, useLabIde } from './materials';

import { makeScreenGeometry, monitorScale, monitorY, monitorZ } from './station-layout';

const button = [2.49, -1.9, 1.52] as const;
export const powerPosition = [
	button[0] * monitorScale,
	monitorY + button[1] * monitorScale,
	monitorZ + button[2] * monitorScale,
] as const;

const speaker = Array.from({ length: 12 }, (_, i): [number, number, number, number, number, number] => [
	-2.48 + i * 0.139,
	-1.91,
	1.476,
	0.045,
	0.102,
	0.018,
]);
const vents: typeof speaker = [];
for (let i = 0; i < 10; i++) {
	const z = 0.98 - i * 0.075;
	vents.push([2.965, 0.67, z, 0.012, 0.82, 0.022], [-2.965, 0.67, z, 0.012, 0.82, 0.022]);
}
const controls: typeof speaker = [
	[0.42, -1.91, 1.479, 0.14, 0.071, 0.022],
	[0.65, -1.91, 1.479, 0.14, 0.071, 0.022],
	[0.88, -1.91, 1.479, 0.14, 0.071, 0.022],
];
const trim: typeof speaker = [
	[-2.635, 0.36, 1.473, 0.14, 3.96, 0.035],
	[2.635, 0.36, 1.473, 0.14, 3.96, 0.035],
	[0, 2.325, 1.473, 5.27, 0.105, 0.035],
	[0, -1.61, 1.473, 5.27, 0.105, 0.035],
];

function IdleGlass({ powered }: { powered: boolean }) {
	const code = useLabIde(powered);
	const invalidate = useThree((state) => state.invalidate);
	const [geometry, setGeometry] = useState<ReturnType<typeof makeScreenGeometry>>();
	useEffect(() => {
		const surface = makeScreenGeometry(5.12, 3.84, 0.23);
		setGeometry(surface);
		return () => surface.dispose();
	}, []);
	useEffect(() => invalidate(), [code, geometry, invalidate]);
	if (!geometry) return null;
	return (
		<mesh position={[0, 0.36, 1.73]} geometry={geometry}>
			{powered ? (
				<meshBasicMaterial color={code ? '#d2def2' : '#203a62'} map={code} toneMapped={false} />
			) : (
				<meshStandardMaterial color="#283039" roughness={0.44} metalness={0.08} />
			)}
		</mesh>
	);
}

export default function CrtMonitorMesh({
	dark,
	powered,
	togglePower,
	x = 0,
}: {
	dark: boolean;
	powered: boolean;
	togglePower?: () => void;
	x?: number;
}) {
	const maps = useCrtMaterials();
	const invalidate = useThree((state) => state.invalidate);
	const element = useThree((state) => state.gl.domElement);
	useEffect(() => {
		invalidate();
	}, [maps, dark, powered, invalidate]);
	useEffect(
		() => () => {
			element.style.cursor = '';
		},
		[element]
	);
	const shell = dark ? '#a89c7f' : '#e0d1af';
	const base = dark ? '#82765d' : '#b9aa8b';
	return (
		<group position={[x, monitorY, monitorZ]} scale={monitorScale}>
			{/* The face never protrudes beyond the curved glass at z=1.50. */}
			<RoundedBox args={[5.92, 4.75, 1.19]} radius={0.16} smoothness={2} position={[0, 0.18, 0.868]}>
				<meshStandardMaterial
					key={maps?.plastic ? 'texture' : 'solid'}
					map={maps?.plastic}
					bumpMap={maps?.plastic}
					bumpScale={0.013}
					color={shell}
					roughness={0.72}
				/>
			</RoundedBox>
			<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.19, -0.65]} scale={[1, 1, 0.81]}>
				<cylinderGeometry args={[4.11, 2.28, 2.4, 4, 1, false, Math.PI / 4]} />
				<meshStandardMaterial color={base} roughness={0.82} />
			</mesh>
			<RoundedBox args={[5.96, 4.78, 0.055]} radius={0.025} smoothness={1} position={[0, 0.18, 0.297]}>
				<meshStandardMaterial color={base} roughness={0.87} />
			</RoundedBox>
			{!togglePower && <IdleGlass powered={powered} />}
			<Blocks boxes={trim} color="#493f32" />
			<Blocks boxes={speaker} color="#6b604c" />
			<Blocks boxes={vents} color="#635949" />
			<Blocks boxes={controls} color={base} />
			<mesh position={[-2.66, -1.72, 1.469]}>
				<boxGeometry args={[0.36, 0.1, 0.017]} />
				<meshStandardMaterial color="#7d7057" roughness={0.65} />
			</mesh>
			<mesh
				position={[...button]}
				rotation={[Math.PI / 2, 0, 0]}
				onClick={(event) => {
					if (!togglePower) return;
					event.stopPropagation();
					togglePower();
				}}
				onPointerOver={(event) => {
					if (!togglePower) return;
					event.stopPropagation();
					element.style.cursor = 'pointer';
				}}
				onPointerOut={() => {
					element.style.cursor = '';
				}}
			>
				<cylinderGeometry args={[0.132, 0.132, 0.079, 20]} />
				<meshStandardMaterial color="#928775" roughness={0.57} />
			</mesh>
			<mesh position={[2.49, -1.9, 1.573]}>
				<ringGeometry args={[0.047, 0.059, 16, 1, Math.PI * 0.64, Math.PI * 1.72]} />
				<meshStandardMaterial color="#413c34" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
			</mesh>
			<mesh position={[2.49, -1.85, 1.574]}>
				<boxGeometry args={[0.012, 0.056, 0.003]} />
				<meshStandardMaterial color="#413c34" polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
			</mesh>
			<mesh position={[2.17, -1.9, 1.485]}>
				<sphereGeometry args={[0.048, 12, 8]} />
				<meshStandardMaterial
					color={powered ? '#64d884' : '#876633'}
					emissive={powered ? '#48f780' : '#412a08'}
					emissiveIntensity={powered ? 1.1 : 0.2}
				/>
			</mesh>
			<mesh position={[0, -2.393, -0.11]}>
				<cylinderGeometry args={[0.78, 1.09, 0.45, 24]} />
				<meshStandardMaterial color={base} roughness={0.82} />
			</mesh>
			<mesh position={[0, -2.672, -0.11]} scale={[1.34, 1, 0.93]}>
				<cylinderGeometry args={[1.22, 1.3, 0.18, 24]} />
				<meshStandardMaterial color={shell} roughness={0.71} />
			</mesh>
		</group>
	);
}
