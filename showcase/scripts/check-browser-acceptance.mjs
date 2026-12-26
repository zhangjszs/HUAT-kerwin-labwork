import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { coreExperimentCatalog } from '../src/components/win7/apps/sandbox/core408-catalog.mjs';

const modulePath = process.env.PLAYWRIGHT_MODULE;
assert.ok(modulePath, 'Set PLAYWRIGHT_MODULE to the installed Playwright module entry');
const { chromium } = await import(pathToFileURL(modulePath).href);
const root = resolve('dist');
const mime = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.jpg': 'image/jpeg',
	'.woff2': 'font/woff2',
};
const server = createServer(async (req, res) => {
	try {
		const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
		let file = resolve(root, '.' + pathname);
		if (file !== root && !file.startsWith(root + sep)) {
			res.writeHead(403).end();
			return;
		}
		if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html');
		const data = await readFile(file);
		res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(data);
	} catch {
		res.writeHead(404).end();
	}
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
	browser = await chromium.launch({ headless: true });
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		reducedMotion: 'reduce',
		acceptDownloads: true,
	});
	await context.route('**/*', (route) =>
		route
			.request()
			.url()
			.startsWith(base + '/')
			? route.continue()
			: route.abort()
	);
	const page = await context.newPage(),
		errors = [];
	page.on('pageerror', (err) => errors.push(String(err)));
	await page.goto(base + '/knowledge/#concept%3Apage-replacement');
	await page.locator('[id="concept:page-replacement"][open]').waitFor();
	assert.ok(
		await page.locator('[id="concept:page-replacement"]').getByText('页式地址转换', { exact: true }).isVisible()
	);
	await page.locator('#kg-query').fill('LRU');
	assert.ok(await page.locator('[id="concept:page-replacement"]').isVisible());
	for (const value of ['TCP三次握手', 'TCP 三次握手']) {
		await page.locator('#kg-query').fill(value);
		assert.ok(await page.locator('[id="archive:computer-network:tcp"]').isVisible(), value);
		assert.equal(await page.locator('[id="concept:page-replacement"]').isVisible(), false);
	}
	await page.locator('#kg-reset').click();
	await page
		.locator('[id="concept:page-replacement"]')
		.getByRole('link', { name: '页式地址转换', exact: true })
		.click();
	await page.locator('[id="concept:paging"][open]').waitFor();
	// One desktop load, all 20 experiment choices and their actual result views.
	await page.goto(base + '/?app=labs&tab=core408&experiment=pages-408');
	const panel = page.locator('.aero-core408');
	await panel.waitFor({ state: 'visible', timeout: 30000 });
	const selector = panel.locator('select');
	assert.equal(await selector.inputValue(), 'pages-408');
	for (const item of coreExperimentCatalog) {
		await selector.selectOption(item.id);
		const last = panel.getByRole('button', { name: /最后一步|Last/ });
		if (await last.isEnabled()) await last.click();
		await panel.getByRole('heading', { name: /最终结果|Final result/ }).waitFor();
	}
	async function runExample(id, button) {
		await selector.selectOption(id);
		await panel.getByRole('button', { name: button }).click();
		assert.equal(await panel.getByRole('alert').count(), 0);
		await panel.getByRole('button', { name: /最后一步|Last/ }).click();
		const [file] = await Promise.all([
			page.waitForEvent('download'),
			panel.getByRole('button', { name: /导出完整实验 JSON|Export full run JSON/ }).click(),
		]);
		const trace = JSON.parse(await readFile(await file.path(), 'utf8'));
		assert.equal(trace.experimentId, id);
		assert.deepEqual(trace.input, JSON.parse(await panel.locator('textarea').inputValue()));
		return trace;
	}
	const disk = await runExample('disk-408', /400.*C-SCAN/);
	assert.equal(disk.result.total, 788);
	assert.equal(disk.frames.find((frame) => frame.label === 'wrap').state.total, 599);
	const largeCache = await runExample('cache-408', /32 KiB/);
	assert.equal(largeCache.frames[0].state.layout.tagBits, 20);
	assert.equal(largeCache.frames[10].state.evicted, 1);
	assert.equal(largeCache.frames.at(-1).state.set, 63);
	const insertion = await runExample('sort-408', /折半插入|binary insertion/);
	assert.equal(insertion.result.comparisons, 7);
	assert.equal(insertion.result.writes, 11);
	await selector.selectOption('alu-408');
	const textarea = panel.locator('textarea');
	await textarea.fill('{"width":8,"a":127,"b":1,"op":"add"}');
	await panel.getByRole('button', { name: /执行实验|Run experiment/ }).click();
	await panel.getByRole('button', { name: /下一步|Next/ }).click();
	await panel.getByRole('button', { name: /最后一步|Last/ }).click();
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		panel.getByRole('button', { name: /导出完整实验 JSON|Export full run JSON/ }).click(),
	]);
	const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
	assert.equal(exported.result.signed, -128);
	assert.equal(exported.result.OF, 1);
	await textarea.fill('not json');
	await panel.getByRole('button', { name: /执行实验|Run experiment/ }).click();
	await panel.getByRole('alert').waitFor();
	await panel.getByRole('button', { name: /恢复示例|Restore example/ }).click();
	assert.equal(await panel.getByRole('alert').count(), 0);
	// Search from the actual desktop and follow a historical sub-lab deep link.
	await page.locator('.aero-start').click();
	const search = page.locator('.aero-start-search');
	await search.fill('操作系统 页面置换');
	const searchResults = page.locator('.aero-start-results [role="option"]');
	await searchResults.first().waitFor();
	assert.ok((await searchResults.count()) <= 8);
	await page.goto(base + '/?open=operating-system&lab=lab-5');
	const frame = page.locator('iframe[src*="lab-lab-5"]');
	await frame.waitFor({ state: 'attached', timeout: 30000 });
	await frame.contentFrame().locator('#lab-lab-5').waitFor({ state: 'attached' });
	// An exam-style workflow from a compact mixed-language query through the exported trace.
	await page.goto(base + '/knowledge/');
	await page.locator('#kg-query').fill('Cache映射');
	const cacheConcept = page.locator('[id="concept:cache"]');
	assert.ok(await cacheConcept.isVisible());
	await cacheConcept.locator('summary').click();
	await cacheConcept.getByRole('link', { name: 'Cache 组相联与 LRU', exact: true }).click();
	await page
		.locator('[id="simulation:cache-408"][open]')
		.getByRole('link', { name: /打开资源/ })
		.click();
	await panel.waitFor({ state: 'visible', timeout: 30000 });
	assert.equal(await selector.inputValue(), 'cache-408');
	const cacheInput = { sets: 4, ways: 4, block: 32, addresses: [0, 31, 128, 256, 384, 512, 0] };
	await textarea.fill(JSON.stringify(cacheInput));
	await panel.getByRole('button', { name: /执行实验|Run experiment/ }).click();
	assert.equal(await panel.getByRole('alert').count(), 0);
	await panel.getByRole('button', { name: /最后一步|Last/ }).click();
	const [cacheDownload] = await Promise.all([
		page.waitForEvent('download'),
		panel.getByRole('button', { name: /导出完整实验 JSON|Export full run JSON/ }).click(),
	]);
	const cacheExport = JSON.parse(await readFile(await cacheDownload.path(), 'utf8'));
	assert.equal(cacheExport.experimentId, 'cache-408');
	assert.deepEqual(cacheExport.input, cacheInput);
	assert.deepEqual(cacheExport.result, { hits: 1, misses: 6, sets: [[2, 3, 4, 0], [], [], []] });
	assert.equal(cacheExport.frames[2].state.offset, 31);
	assert.equal(cacheExport.frames[6].state.evicted, 0);

	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(base + '/knowledge/');
	await page.locator('#kg-query').fill('CRC');
	assert.ok(await page.locator('[id="concept:crc"]').isVisible());
	assert.ok(
		await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2),
		'Mobile graph overflows'
	);
	assert.deepEqual(errors, []);
	console.log(
		'Browser acceptance: graph, 20 core experiments, replay/export, validation, search, archive deep link, mobile graph'
	);
} finally {
	await browser?.close();
	await new Promise((r) => server.close(r));
}
