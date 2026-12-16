import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { knowledgeAliases, makeLabEntries, rankSearch } from '../src/lib/knowledge-search.mjs';

const home = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const escaped = home.match(/data-manifest="([^"]+)"/)?.[1];
assert.ok(escaped, 'Missing content manifest');
const manifest = JSON.parse(
	escaped.replace(
		/&(?:quot|amp|lt|gt|#39);/g,
		(entity) => ({ '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&#39;': "'" })[entity]
	)
);
const entries = makeLabEntries(manifest.projects, (zh) => zh);
let count = 0;
const key = (entry) => entry.target.slug + ':' + entry.target.lab;
assert.ok(entries.length >= 127);
assert.equal(new Set(entries.map(key)).size, entries.length);
for (const project of manifest.projects) {
	const html = readFileSync(new URL('../dist' + project.url + 'index.html', import.meta.url), 'utf8');
	for (const lab of project.subLabs ?? []) {
		const expected = project.slug + ':' + lab.id;
		assert.ok(html.includes('id="lab-' + lab.id + '"'), 'Missing anchor: ' + expected);
		const query = project.courseTitle.zh + ' ' + lab.title;
		assert.ok(rankSearch(entries, query).some((entry) => key(entry) === expected), query + ' → ' + expected);
		count++;
	}
}
let aliasCases = 0;
for (const [id, aliases] of Object.entries(knowledgeAliases)) {
	const project = manifest.projects.find((item) => id.startsWith(item.courseId + ':'));
	assert.ok(project, id);
	const lab = id.slice(project.courseId.length + 1);
	assert.ok(project.subLabs?.some((item) => item.id === lab), id);
	for (const alias of aliases) {
		const query = project.courseTitle.zh + ' ' + alias;
		assert.ok(rankSearch(entries, query).some((entry) => key(entry) === project.slug + ':' + lab), query);
		aliasCases++;
	}
}
assert.ok(aliasCases >= 100);
console.log(`子实验标题查询 ${count} 条；课程限定别名查询 ${aliasCases} 条；所有子实验锚点存在。`);
