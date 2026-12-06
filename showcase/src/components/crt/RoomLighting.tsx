import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { AdditiveBlending } from 'three';
import { useWindowSpill } from './materials';

function WindowSpill() {
	const map = useWindowSpill();
	const invalidate = useThree((state) => state.invalidate);
	useEffect(() => invalidate(), [map, invalidate]);
	if (!map) return null;
	return (
		<mesh position={[-6.7, -5.998, 3.28]} rotation={[-Math.PI / 2, 0, 0.41]} renderOrder={-1}>
			<planeGeometry args={[5.34, 10.8]} />
			<meshBasicMaterial
				color="#c6e7ff"
				map={map}
				transparent
				depthWrite={false}
				blending={AdditiveBlending}
				opacity={0.32}
				toneMapped={false}
			/>
		</mesh>
	);
}

export default function RoomLighting({ dark }: { dark: boolean }) {
	// A short, cool reflected fill separates the unpowered 043 and the steel frames.
	// It does not cast real-time shadows or change the CRT and red marquee lighting.
	return dark ? (
		<pointLight position={[7.12, -3.48, 1.58]} color="#aebacc" intensity={3.9} distance={7.5} decay={2} />
	) : (
		<WindowSpill />
	);
}
