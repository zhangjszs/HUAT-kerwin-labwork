import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const examples = [
	['projects/operating-system', '时间复杂度'],
	['deep-dives/maze-algorithms', '路径质量'],
];

for (const [route, expectedText] of examples) {
	const html = readFileSync(new URL(`../dist/${route}/index.html`, import.meta.url), 'utf8');
	const table = html.match(/<table\b[^>]*>[\s\S]*?<\/table>/i)?.[0];
	assert.ok(table, `/${route}/ 应生成 HTML 表格，而不是 Markdown 管道符文本`);
	assert.match(table, /<th\b/i, route);
	assert.match(table, /<td\b/i, route);
	assert.ok(table.includes(expectedText), `/${route}/ 表格内容缺失：${expectedText}`);
	assert.match(html, /<div\b(?=[^>]*class="[^"]*\bcontent-table\b)(?=[^>]*tabindex="0")/i, route);
	console.log(`通过 /${route}/ 表格产物检查`);
}
