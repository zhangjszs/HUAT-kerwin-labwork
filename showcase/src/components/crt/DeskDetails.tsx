import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { CatmullRomCurve3, Vector3 } from 'three';
import { useLabReport } from './materials';
import { worktopY } from './station-layout';

const cable = new CatmullRomCurve3(
	[
		[2.27, -0.035, 0.65], // start inside the existing round grommet
		[2.27, 0.13, 0.65],
		[2.16, 0.17, 0.68],
		[1.96, 0.04, 0.71],
		[1.67, 0.033, 0.7],
	].map(([x, y, z]) => new Vector3(x, worktopY + y!, z))
);

export default function DeskDetails() {
	const report = useLabReport();
	const invalidate = useThree((state) => state.invalidate);
	useEffect(() => invalidate(), [report, invalidate]);
	return (
		<>
			<group position={[-1.73, worktopY, 1.32]} rotation={[0, -0.4, 0]}>
				<mesh position={[0.044, 0.009, 0.021]} rotation={[0, 0.08, 0]}>
					<boxGeometry args={[0.66, 0.012, 0.934]} />
					<meshStandardMaterial color="#e6e3d5" roughness={0.94} />
				</mesh>
				<mesh position={[0.016, 0.018, -0.006]} rotation={[0, -0.046, 0]}>
					<boxGeometry args={[0.66, 0.012, 0.934]} />
					<meshStandardMaterial color="#f2f0e6" roughness={0.93} />
				</mesh>
				<mesh position={[0, 0.028, -0.03]} rotation={[0, 0.055, 0]}>
					<boxGeometry args={[0.66, 0.012, 0.934]} />
					<meshStandardMaterial color="#faf9ef" roughness={0.95} />
				</mesh>
				{report && (
					<mesh position={[0, 0.035, -0.03]} rotation={[-Math.PI / 2, 0, 0.055]}>
						<planeGeometry args={[0.654, 0.926]} />
						<meshStandardMaterial map={report} roughness={0.94} polygonOffset polygonOffsetFactor={-1} />
					</mesh>
				)}
				<group position={[0.13, 0.057, 0.042]} rotation={[0, 0.92, 0]}>
					<mesh rotation={[Math.PI / 2, 0, 0]}>
						<cylinderGeometry args={[0.024, 0.023, 0.46, 8]} />
						<meshStandardMaterial color="#142848" roughness={0.45} />
					</mesh>
					<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.25]}>
						<cylinderGeometry args={[0.024, 0.008, 0.046, 8]} />
						<meshStandardMaterial color="#15212e" roughness={0.45} />
					</mesh>
					<mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.185]}>
						<cylinderGeometry args={[0.027, 0.027, 0.07, 8]} />
						<meshStandardMaterial color="#305a98" roughness={0.45} />
					</mesh>
				</group>
			</group>
			<mesh>
				<tubeGeometry args={[cable, 20, 0.028, 6, false]} />
				<meshStandardMaterial color="#124aa8" roughness={0.73} />
			</mesh>
			<mesh position={[1.638, worktopY + 0.034, 0.699]} rotation={[0, -0.083, 0]}>
				<boxGeometry args={[0.127, 0.063, 0.082]} />
				<meshStandardMaterial color="#507fa9" roughness={0.57} />
			</mesh>
		</>
	);
}
