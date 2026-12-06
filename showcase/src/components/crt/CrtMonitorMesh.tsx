import { RoundedBox } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import type { Texture } from 'three';
import { useCrtMaterials } from './materials';

export const screen = { width: 5.12, height: 3.84, centerY: 0.36, z: 1.48 };
export const powerPosition = [2.43, -1.86, 1.52] as const;

function Box({
	at,
	dimensions,
	color,
	roughness = 0.75,
	map,
}: {
	at: [number, number, number];
	dimensions: [number, number, number];
	color: string;
	roughness?: number;
	map?: Texture | null;
}) {
	return (
		<mesh position={at}>
			<boxGeometry args={dimensions} />
			<meshStandardMaterial key={map ? 'textured' : 'plain'} color={color} roughness={roughness} map={map} />
		</mesh>
	);
}

function PropsOnDesk({ dark }: { dark: boolean }) {
	return (
		<>
			<group position={[0.05, -2.71, 2.04]} rotation={[0, -0.075, 0]}>
				<Box at={[0, 0.03, 0]} dimensions={[3.7, 0.15, 1.03]} color={dark ? '#777160' : '#c4b394'} />
				<group position={[-0.45, 0.116, -0.31]}>
					{Array.from({ length: 4 }, (_, row) =>
						Array.from({ length: 11 }, (_, col) => (
							<Box
								key={row * 11 + col}
								at={[(col - 5) * 0.228 + (row % 2) * 0.045, 0, row * 0.174]}
								dimensions={[row === 3 && col === 5 ? 0.39 : 0.19, 0.052, 0.139]}
								color={col === 0 || col === 10 || row === 0 ? '#8d887c' : '#d3cbbb'}
							/>
						))
					)}
				</group>
				<Box at={[1.34, 0.116, -0.02]} dimensions={[0.52, 0.055, 0.62]} color="#928e82" />
				<Box at={[1.54, 0.118, -0.39]} dimensions={[0.07, 0.05, 0.055]} color="#6eae83" />
			</group>
			<group position={[2.96, -2.727, 2.04]} rotation={[0, -0.28, 0]}>
				<Box at={[0.11, -0.01, 0.09]} dimensions={[0.79, 0.052, 0.83]} color="#343548" />
				<group position={[-0.07, 0.04, 0]} rotation={[0, 0.24, 0]}>
					<Box at={[0, 0, 0]} dimensions={[0.79, 0.055, 0.83]} color="#2c4654" />
					<Box at={[0, 0.033, -0.23]} dimensions={[0.39, 0.014, 0.27]} color="#a8abb0" roughness={0.34} />
					<Box at={[0.05, 0.036, 0.18]} dimensions={[0.61, 0.007, 0.23]} color="#c6ad7d" />
				</group>
			</group>
			<Box at={[-2.57, -1.86, 1.489]} dimensions={[0.33, 0.118, 0.02]} color="#827350" />
			<Box at={[-2.57, -1.86, 1.501]} dimensions={[0.24, 0.021, 0.007]} color="#dbcfaa" />
		</>
	);
}

export default function CrtMonitorMesh({ dark, powered }: { dark: boolean; powered: boolean }) {
	const maps = useCrtMaterials();
	const invalidate = useThree((state) => state.invalidate);
	useEffect(() => {
		invalidate();
	}, [maps, dark, powered, invalidate]);
	const shell = dark ? '#a99b7e' : '#e0ceb0';
	const trim = dark ? '#82765d' : '#b3a183';
	return (
		<>
			<RoundedBox args={[5.89, 4.71, 1.3]} radius={0.16} smoothness={2} position={[0, 0.17, 0.7]}>
				{/* Recompile the shader when the procedural textures first become available. */}
				<meshStandardMaterial
					key={maps?.plastic ? 'textured' : 'plain'}
					map={maps?.plastic}
					bumpMap={maps?.plastic}
					bumpScale={0.014}
					color={shell}
					roughness={0.72}
				/>
			</RoundedBox>
			<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.17, -0.64]} scale={[1, 1, 0.79]}>
				<cylinderGeometry args={[2.42, 4.48, 2.3, 4, 1, false, Math.PI / 4]} />
				<meshStandardMaterial color={trim} roughness={0.85} />
			</mesh>
			<RoundedBox args={[5.64, 4.48, 0.26]} radius={0.13} smoothness={2} position={[0, 0.2, 1.34]}>
				<meshStandardMaterial color={shell} roughness={0.69} />
			</RoundedBox>
			<RoundedBox args={[5.31, 4.02, 0.12]} radius={0.08} smoothness={2} position={[0, 0.36, 1.44]}>
				<meshStandardMaterial color="#252a29" roughness={0.84} />
			</RoundedBox>
			<mesh position={[0, screen.centerY, 1.49]} scale={[2.6, 1.97, 0.057]}>
				<sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI]} />
				<meshPhysicalMaterial color="#101a20" clearcoat={0.7} roughness={0.35} />
			</mesh>
			{Array.from({ length: 11 }, (_, i) => (
				<Box key={i} at={[-2.23 + i * 0.135, -1.86, 1.477]} dimensions={[0.054, 0.13, 0.014]} color="#504c3f" />
			))}
			{Array.from({ length: 9 }, (_, i) => (
				<Box key={i} at={[2.955, 0.96 - i * 0.15, 0.39]} dimensions={[0.022, 0.055, 0.64]} color="#484439" />
			))}
			<mesh position={[...powerPosition]} rotation={[Math.PI / 2, 0, 0]}>
				<cylinderGeometry args={[0.122, 0.142, 0.083, 20]} />
				<meshStandardMaterial color="#7e7666" metalness={0.16} roughness={0.5} />
			</mesh>
			<mesh position={[2.15, -1.86, 1.494]}>
				<sphereGeometry args={[0.048, 12, 8]} />
				<meshStandardMaterial
					color={powered ? '#31ab68' : '#946523'}
					emissive={powered ? '#37ff88' : '#5c3509'}
					emissiveIntensity={powered ? 1.15 : 0.22}
				/>
			</mesh>
			<mesh position={[0, -2.35, -0.04]}>
				<cylinderGeometry args={[0.75, 1.03, 0.53, 28]} />
				<meshStandardMaterial color={trim} roughness={0.82} />
			</mesh>
			<mesh position={[0, -2.67, -0.03]} scale={[1.4, 1, 0.92]}>
				<cylinderGeometry args={[1.24, 1.32, 0.2, 32]} />
				<meshStandardMaterial color={shell} roughness={0.68} />
			</mesh>
			<Box at={[0, -2.88, -0.2]} dimensions={[18, 0.24, 11]} map={maps?.wood} color={dark ? '#3e3128' : '#a57149'} />
			<PropsOnDesk dark={dark} />
			{Array.from({ length: 16 }, (_, i) => (
				<Box
					key={i}
					at={[0, -2.758, -5.27 + i * 0.68]}
					dimensions={[17.8, 0.003, 0.018]}
					color={dark ? '#3b3028' : '#8b5b38'}
				/>
			))}
			<ambientLight intensity={dark ? 0.5 : 1.15} />
			<directionalLight position={[-4, 6, 4]} intensity={dark ? 1.2 : 2.45} color={dark ? '#a1c5fb' : '#fff1d8'} />
			<pointLight
				position={[0, 0.4, 2.15]}
				color="#51dfd5"
				intensity={dark && powered ? 8 : 0}
				distance={4.5}
				decay={2}
			/>
		</>
	);
}
