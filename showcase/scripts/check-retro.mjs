import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const dist = new URL('../dist/', import.meta.url);
const home = readFileSync(new URL('index.html', dist), 'utf8');
assert.match(home, /id="classic-home"/);
const escaped = home.match(/data-manifest="([^"]+)"/)?.[1];
assert.ok(escaped, 'Homepage must have a build-time content manifest');
const manifest = JSON.parse(
	escaped.replace(
		/&(?:quot|amp|lt|gt|#39);/g,
		(entity) =>
			({
				'&quot;': '"',
				'&amp;': '&',
				'&lt;': '<',
				'&gt;': '>',
				'&#39;': "'",
			})[entity]
	)
);
assert.ok(manifest.projects.length > 0 && manifest.articles.length > 0);
assert.equal(
	manifest.engineeringLab,
	'https://zhangjszs.github.io/kerwin-lab-os/?open=engineeringlab',
	'The modern workstation shortcut must open the Engineering Lab'
);
for (const url of [manifest.about, ...manifest.projects.map((p) => p.url), ...manifest.articles.map((a) => a.url)]) {
	assert.match(url, /^\/(?:[\w-]+\/)+$/);
	assert.ok(existsSync(new URL(`${url.slice(1)}index.html`, dist)), `Static route missing: ${url}`);
}
const assetRoot = new URL('_astro/', dist);
const mount = readdirSync(assetRoot).find((name) => /^mount\..*\.js$/.test(name));
assert.ok(mount, 'The desktop must have a generated mount entry');
assert.match(readFileSync(new URL(mount, assetRoot), 'utf8'), /Kerwin Lab OS\.exe/);
const scene = readdirSync(assetRoot).filter((name) => /^CrtScene\..*\.js$/.test(name));
assert.equal(scene.length, 1, 'CRT runtime must have its own generated chunk');
assert.ok(!home.includes(scene[0]), 'Homepage HTML must not preload the CRT runtime');
for (const entry of [
	'GamesApp',
	'Minesweeper',
	'Solitaire',
	'PurblePairs',
	'CmdApp',
	'PaintApp',
	'EditorApp',
	'CalculatorApp',
	'RecycleBinApp',
	'Screensaver',
]) {
	const chunks = readdirSync(assetRoot).filter((name) => name.startsWith(entry + '.') && name.endsWith('.js'));
	assert.equal(chunks.length, 1, `${entry} must remain in its own JavaScript chunk`);
	assert.ok(!home.includes(chunks[0]), `Homepage HTML must not load ${entry}`);
}
assert.doesNotMatch(
	home,
	/\.(?:aero-games|aero-cmd|aero-paint|aero-screensaver|aero-calculator|aero-calc|aero-editor|aero-recycle-bin)\s*\{/,
	'App styling must stay out of initial HTML'
);
const bytes = gzipSync(readFileSync(new URL(scene[0], assetRoot))).byteLength;
assert.ok(bytes < 350_000, `CRT runtime exceeded its 350 kB gzip budget: ${bytes} bytes`);
console.log(
	`核对 ${manifest.projects.length} 个课程项目和 ${manifest.articles.length} 篇专题；3D 独立包 ${bytes} B gzip。`
);
