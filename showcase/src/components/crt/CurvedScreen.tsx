import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CanvasTexture, LinearFilter, PlaneGeometry, SRGBColorSpace, type ShaderMaterial, type Vector2 } from 'three';
import type { LabworkManifest } from '../../lib/labwork-manifest';
import { createCanvasOs } from './crt-canvas-os';
import { crtFragmentShader, crtVertexShader } from './crt-shader';

export const crtScreen = { width: 5.12, height: 3.84, centerY: 0.36, edgeZ: 1.5, centerZ: 1.73 };

type Properties = {
	manifest: LabworkManifest;
	lang: 'zh' | 'en';
	wallpaper: 'harmony' | 'bliss';
	scan: boolean;
	powered: boolean;
	seated: boolean;
	sit: () => void;
	ready: () => void;
	action: (item: { type: 'read'; url: string; title: string } | { type: 'external'; url: string }) => void;
};

function makeScreenGeometry() {
	const { width, height, centerZ, edgeZ } = crtScreen;
	const sag = centerZ - edgeZ;
	const radius = (width ** 2 / 4 + height ** 2 / 4 + sag ** 2) / (2 * sag);
	const surface = new PlaneGeometry(width, height, 28, 22);
	const points = surface.attributes.position!;
	for (let i = 0; i < points.count; i++) {
		const radiusAtPointSquared = points.getX(i) ** 2 + points.getY(i) ** 2;
		points.setZ(i, Math.sqrt(radius ** 2 - radiusAtPointSquared) - radius);
	}
	surface.computeVertexNormals();
	surface.computeBoundingSphere();
	return surface;
}

export default function CurvedScreen({
	manifest,
	lang,
	wallpaper,
	scan,
	powered,
	seated,
	sit,
	ready,
	action,
}: Properties) {
	const invalidate = useThree((state) => state.invalidate);
	const [screen, setScreen] = useState<{
		ui: ReturnType<typeof createCanvasOs>;
		geometry: PlaneGeometry;
		uniforms: { uDesktop: { value: CanvasTexture }; uScan: { value: number }; uPower: { value: number } };
	}>();
	const sentReady = useRef(false);
	const paintedScreen = useRef<typeof screen>(undefined);
	const enabled = useRef(powered);
	const material = useRef<ShaderMaterial>(null);
	const press = useRef<{ x: number; y: number; id: number } | null>(null);

	useEffect(() => {
		const canvas = document.createElement('canvas');
		canvas.width = 1024;
		canvas.height = 768;
		const ui = createCanvasOs(manifest, canvas);
		const texture = new CanvasTexture(canvas);
		const geometry = makeScreenGeometry();
		texture.colorSpace = SRGBColorSpace;
		texture.generateMipmaps = false;
		texture.minFilter = texture.magFilter = LinearFilter;
		setScreen({
			ui,
			geometry,
			uniforms: { uDesktop: { value: texture }, uScan: { value: 0 }, uPower: { value: Number(enabled.current) } },
		});
		return () => {
			texture.dispose();
			geometry.dispose();
		};
	}, [manifest]);

	const refresh = useCallback(() => {
		if (!screen) return;
		screen.ui.draw({ lang, wallpaper });
		paintedScreen.current = screen;
		screen.uniforms.uDesktop.value.needsUpdate = true;
		invalidate();
	}, [screen, lang, wallpaper, invalidate]);

	useEffect(() => {
		if (!screen) return;
		refresh();
		if (!powered) return;
		let timer: number;
		function scheduleMinute() {
			timer = window.setTimeout(
				() => {
					refresh();
					scheduleMinute();
				},
				60_000 - (Date.now() % 60_000) + 15
			);
		}
		scheduleMinute();
		return () => window.clearTimeout(timer);
	}, [screen, powered, refresh]);

	useEffect(() => {
		if (!material.current) return;
		material.current.uniforms.uScan!.value = Number(scan);
		invalidate();
	}, [screen, scan, invalidate]);

	useEffect(() => {
		enabled.current = powered;
		invalidate();
	}, [powered, invalidate]);

	useFrame((_, delta) => {
		const power = material.current?.uniforms.uPower;
		if (!power) return;
		const target = Number(powered);
		if (power.value === target) return;
		const step = Math.min(Math.max(delta, 1 / 120), 1 / 30) / (powered ? 0.42 : 0.48);
		power.value = powered ? Math.min(1, power.value + step) : Math.max(0, power.value - step);
		if (power.value !== target) invalidate();
	});

	function desktopPoint(uv: Vector2) {
		return { x: uv.x * 1024, y: (1 - uv.y) * 768 };
	}

	if (!screen) return null;
	return (
		<mesh
			geometry={screen.geometry}
			position={[0, crtScreen.centerY, crtScreen.centerZ]}
			onAfterRender={() => {
				if (sentReady.current || paintedScreen.current !== screen) return;
				sentReady.current = true;
				ready();
			}}
			onPointerDown={(event) => {
				if (!event.isPrimary || event.button !== 0 || !event.uv || !powered) return;
				press.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
				event.stopPropagation();
			}}
			onPointerCancel={() => {
				press.current = null;
			}}
			onPointerMove={(event: ThreeEvent<PointerEvent>) => {
				const down = press.current;
				if (down && down.id === event.pointerId && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5) {
					press.current = null;
				}
				if (!seated || !powered || event.buttons || !event.uv) return;
				const { x, y } = desktopPoint(event.uv);
				if (screen.ui.move(x, y)) refresh();
			}}
			onPointerOut={() => {
				press.current = null;
				if (screen.ui.leave()) refresh();
			}}
			onClick={(event) => {
				const down = press.current;
				press.current = null;
				if (!down || event.delta > 5 || !powered || !event.uv) return;
				event.stopPropagation();
				if (!seated) {
					sit();
					return;
				}
				const { x, y } = desktopPoint(event.uv);
				const selected = screen.ui.click(x, y);
				refresh();
				if (selected) action(selected);
			}}
			onWheel={(event) => {
				if (!seated || !powered) return;
				event.stopPropagation();
				if (screen.ui.wheel(event.deltaY)) refresh();
			}}
		>
			<shaderMaterial
				ref={material}
				uniforms={screen.uniforms}
				vertexShader={crtVertexShader}
				fragmentShader={crtFragmentShader}
				toneMapped={false}
			/>
		</mesh>
	);
}
