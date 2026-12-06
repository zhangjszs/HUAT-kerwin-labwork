import { useEffect, useState } from 'react';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

function surface(kind: 'plastic' | 'tile' | 'board' | 'badge', station = '042') {
	const canvas = document.createElement('canvas');
	canvas.width = kind === 'board' ? 768 : kind === 'badge' ? 192 : 128;
	canvas.height = kind === 'board' ? 240 : kind === 'badge' ? 64 : 128;
	const context = canvas.getContext('2d');
	if (!context) return null;
	const { width, height } = canvas;
	if (kind === 'board') {
		context.fillStyle = '#23568d';
		context.fillRect(0, 0, width, height);
		context.strokeStyle = '#edf4fa';
		context.lineWidth = 4;
		context.strokeRect(9, 9, width - 18, height - 18);
		context.fillStyle = '#fff';
		context.font = 'bold 48px "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", sans-serif';
		context.textAlign = 'center';
		context.fillText('计算机实验室管理规定', width / 2, 63);
		context.fillRect(80, 79, width - 160, 2);
		context.font = '23px "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", sans-serif';
		[
			'一、按编号就座，遵守上机秩序',
			'二、禁止携带食品、饮料进入机房',
			'三、爱护设备，未经许可不得改动接线',
			'四、实验结束后关机并整理桌面',
		].forEach((line, i) => context.fillText(line, width / 2, 112 + i * 30));
	} else if (kind === 'badge') {
		context.fillStyle = '#795f48';
		context.fillRect(0, 0, width, height);
		context.fillStyle = '#215789';
		context.strokeStyle = '#e8f5ff';
		context.lineWidth = 4;
		context.beginPath();
		context.roundRect(3, 3, width - 6, height - 6, 12);
		context.fill();
		context.stroke();
		context.fillStyle = '#f6fbff';
		context.font = 'bold 48px monospace';
		context.textAlign = 'center';
		context.fillText(station, width / 2, 49);
	} else {
		const image = context.createImageData(width, height);
		let seed = 2701;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
				const noise = (seed >>> 24) / 255 - 0.5;
				const tone =
					kind === 'tile'
						? x <= 2 || y <= 2
							? 158
							: 228 + noise * 20 - 6 * Math.sin((x + y) / 23)
						: 238 + noise * 18 + 3 * Math.sin(x / 7) * Math.sin(y / 8);
				const i = (y * width + x) * 4;
				image.data[i] = image.data[i + 1] = image.data[i + 2] = tone;
				image.data[i + 3] = 255;
			}
		}
		context.putImageData(image, 0, 0);
	}
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	if (kind === 'tile' || kind === 'plastic') {
		texture.wrapS = texture.wrapT = RepeatWrapping;
		texture.repeat.set(kind === 'tile' ? 12 : 5, kind === 'tile' ? 9 : 5);
	}
	texture.anisotropy = 4;
	return texture;
}

export function useCrtMaterials(scope: 'monitor' | 'room' = 'monitor') {
	const [maps, setMaps] = useState<{
		plastic?: CanvasTexture | null;
		tile?: CanvasTexture | null;
		board?: CanvasTexture | null;
		badge?: CanvasTexture | null;
		leftBadge?: CanvasTexture | null;
		rightBadge?: CanvasTexture | null;
	}>();
	useEffect(() => {
		const textures =
			scope === 'room'
				? {
						tile: surface('tile'),
						board: surface('board'),
						badge: surface('badge'),
						leftBadge: surface('badge', '041'),
						rightBadge: surface('badge', '043'),
					}
				: { plastic: surface('plastic') };
		setMaps(textures);
		return () => Object.values(textures).forEach((texture) => texture?.dispose());
	}, [scope]);
	return maps;
}

// Sample a small glyph mask into spaced red diodes; textures are replaced only when labels change.
export function useLabMarquee(lang: 'zh' | 'en') {
	const [map, setMap] = useState<CanvasTexture>();
	useEffect(() => {
		const mask = document.createElement('canvas');
		mask.width = 300;
		mask.height = 49;
		const glyphs = mask.getContext('2d', { willReadFrequently: true });
		const canvas = document.createElement('canvas');
		canvas.width = mask.width * 3;
		canvas.height = mask.height * 3;
		const pixels = canvas.getContext('2d');
		if (!glyphs || !pixels) return;
		const { width, height } = mask;
		glyphs.fillStyle = '#fff';
		glyphs.font = 'bold 20px "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", sans-serif';
		glyphs.textBaseline = 'middle';
		const [title, prompt] =
			lang === 'en'
				? ['LAB: PROCESS SCHEDULING', 'COMPARE FCFS, SJF & RR']
				: ['本节实验：进程调度', '请比较 FCFS、SJF 与 RR'];
		glyphs.fillText(title, 7, 13, width - 14);
		glyphs.fillText(prompt, 7, 36, width - 14);
		const alpha = glyphs.getImageData(0, 0, width, height).data;

		pixels.fillStyle = '#200709';
		pixels.fillRect(0, 0, canvas.width, canvas.height);
		for (let y = 2; y < height - 2; y++) {
			for (let x = 2; x < width - 2; x++) {
				const a = alpha[(y * width + x) * 4 + 3]! / 255;
				if (a > 0.11) {
					pixels.fillStyle = 'rgba(255,44,20,' + (0.36 + a * 0.5) + ')';
					pixels.fillRect(x * 3, y * 3, 3, 3);
				}
				pixels.fillStyle = a > 0.11 ? 'rgb(255,' + Math.round(35 + a * 74) + ',33)' : '#330a0d';
				pixels.fillRect(x * 3, y * 3, 2, 2);
			}
		}
		const texture = new CanvasTexture(canvas);
		texture.colorSpace = SRGBColorSpace;
		texture.anisotropy = 4;
		texture.needsUpdate = true;
		setMap(texture);
		return () => texture.dispose();
	}, [lang]);
	return map;
}

function useRoomTexture(
	paint: (context: CanvasRenderingContext2D) => void,
	width: number,
	height: number,
	enabled = true
) {
	const [map, setMap] = useState<CanvasTexture>();
	useEffect(() => {
		if (!enabled) return;
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext('2d');
		if (!context) return;
		paint(context);
		const texture = new CanvasTexture(canvas);
		texture.colorSpace = SRGBColorSpace;
		setMap(texture);
		return () => texture.dispose();
	}, [paint, width, height, enabled]);
	return enabled ? map : undefined;
}

function paintContactShadow(context: CanvasRenderingContext2D) {
	const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 31);
	gradient.addColorStop(0, 'rgba(15,22,31,0.65)');
	gradient.addColorStop(0.26, 'rgba(15,22,31,0.49)');
	gradient.addColorStop(0.57, 'rgba(15,22,31,0.19)');
	gradient.addColorStop(1, 'rgba(15,22,31,0)');
	context.fillStyle = gradient;
	context.fillRect(0, 0, 64, 64);
}

export function useContactShadow() {
	return useRoomTexture(paintContactShadow, 64, 64);
}

function paintLabIde(context: CanvasRenderingContext2D) {
	context.fillStyle = '#132548';
	context.fillRect(0, 0, 384, 288);
	context.fillStyle = '#285591';
	context.fillRect(0, 0, 384, 31);
	context.fillRect(0, 272, 384, 16);
	context.fillStyle = '#9ebbe0';
	context.fillRect(0, 30, 384, 3);
	context.fillStyle = '#edf5ff';
	context.font = 'bold 16px monospace';
	context.fillText('HUAT Lab 041  -  maze.cpp', 11, 21);
	context.fillStyle = '#172f57';
	context.fillRect(0, 33, 33, 239);
	context.font = '14px monospace';
	const lines = [
		'#include <queue>',
		'// Maze lab: breadth-first',
		'queue<Node> open;',
		'open.push(start);',
		'while (!open.empty()) {',
		'  auto p = open.front();',
		'  open.pop();',
		'  if (p == goal) break;',
		'  add_neighbors(p);',
		'}',
	];
	lines.forEach((line, index) => {
		const y = 50 + index * 19;
		context.fillStyle = '#8099b9';
		context.fillText(String(index + 1), 8, y);
		context.fillStyle = index === 1 ? '#a5d5c7' : '#f3f7fd';
		context.fillText(line, 44, y);
	});
	context.fillStyle = '#a7ccec';
	context.fillText('C++   UTF-8', 253, 284);
}

export function useLabIde(enabled: boolean) {
	return useRoomTexture(paintLabIde, 384, 288, enabled);
}

function paintLabReport(context: CanvasRenderingContext2D) {
	context.fillStyle = '#fcfaed';
	context.fillRect(0, 0, 106, 150);
	context.strokeStyle = '#707d92';
	context.strokeRect(7, 7, 92, 136);
	context.fillStyle = '#23344f';
	context.textAlign = 'center';
	context.font = 'bold 12px "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", sans-serif';
	context.fillText('实验报告', 53, 25);
	context.fillStyle = '#6c8097';
	context.fillRect(19, 31, 68, 1);
	for (let y = 47; y < 126; y += 10) {
		context.fillRect(13, y, y === 117 ? 50 : 79, 1);
	}
}

export function useLabReport() {
	return useRoomTexture(paintLabReport, 106, 150);
}

function paintWindowSpill(context: CanvasRenderingContext2D) {
	// A fixed gobo: two pane stripes and the opaque mullions, defocused on the tiles.
	const light = context.createLinearGradient(0, 20, 0, 242);
	light.addColorStop(0, 'rgba(255,255,255,0)');
	light.addColorStop(0.22, 'rgba(255,255,255,0.91)');
	light.addColorStop(0.62, 'rgba(255,255,255,0.71)');
	light.addColorStop(1, 'rgba(255,255,255,0)');
	context.fillStyle = light;
	context.filter = 'blur(5px)';
	for (const x of [18, 68]) {
		context.fillRect(x, 20, 41, 112);
		context.fillRect(x, 142, 41, 101);
	}
}

export function useWindowSpill() {
	return useRoomTexture(paintWindowSpill, 128, 256);
}
