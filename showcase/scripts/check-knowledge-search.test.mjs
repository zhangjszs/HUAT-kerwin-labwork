import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	makeLabEntries,
	normalizeSearch,
	rankSearch,
	resolveArchiveTarget,
	searchWords,
} from '../src/lib/knowledge-search.mjs';

const projects = [
	{
		courseId: 'operating-system',
		courseTitle: { zh: '操作系统', en: 'Operating systems' },
		slug: 'operating-system',
		subLabs: [{ id: 'lab-5', title: '分区分配与页置换', summary: 'FIFO、LRU、OPT' }],
	},
	{
		courseId: 'computer-network',
		courseTitle: { zh: '计算机网络', en: 'Computer networks' },
		slug: 'computer-network',
		subLabs: [{ id: 'tcp', title: 'TCP 仿真与报文观察', summary: 'Wireshark 握手' }],
	},
];
const entries = makeLabEntries(projects, (zh) => zh);
test('course-scoped Chinese synonyms return the exact sub-lab', () => {
	assert.equal(rankSearch(entries, '操作系统 页面置换')[0].target.lab, 'lab-5');
	assert.equal(rankSearch(entries, '计算机网络 三次握手')[0].target.lab, 'tcp');
});
test('normalizes width, case, and accents', () => {
	assert.equal(normalizeSearch(' ＴＣＰ  '), 'tcp');
	assert.equal(normalizeSearch('Café'), 'cafe');
	assert.equal(rankSearch(entries, 'ＬＲＵ')[0].target.lab, 'lab-5');
});
test('does not match short ASCII acronyms inside unrelated words', () => {
	assert.deepEqual(rankSearch([{ text: 'prepared', keywords: [] }], 'RED'), []);
	assert.deepEqual(rankSearch([{ text: 'startup', keywords: [] }], 'ARP'), []);
});
test('exact titles rank ahead of matches only in keywords; result limit is stable', () => {
	const corpus = [
		{ text: 'other', keywords: ['TCP'] },
		{ text: 'TCP', keywords: [] },
	];
	assert.equal(rankSearch(corpus, 'tcp', 1)[0].text, 'TCP');
	assert.deepEqual(rankSearch(corpus, ''), []);
	assert.deepEqual(rankSearch(corpus, 'unrelated nonsense'), []);
	assert.deepEqual(rankSearch(corpus, 'x'.repeat(257)), []);
});
test('sub-lab result carries legacy slug and local lab ID', () => {
	assert.deepEqual(entries[0].target, { id: 'explorer', slug: 'operating-system', lab: 'lab-5' });
	assert.match(entries[0].category, /操作系统/);
});

test('handles mixed Han/ASCII queries without requiring spaces', () => {
	assert.equal(rankSearch(entries, '操作系统ＬＲＵ')[0].target.lab, 'lab-5');
	assert.equal(rankSearch(entries, 'TCP三次握手')[0].target.lab, 'tcp');
});

test('shared search splits unspaced Han, acronyms and A* without dropping the asterisk', () => {
	assert.deepEqual(searchWords('ＴＣＰ三次握手'), searchWords('TCP 三次握手'));
	assert.deepEqual(searchWords('A*寻路'), ['a*', '寻路']);
	assert.deepEqual(searchWords(''), []);
});

test('preserves incremental program lookup while rejecting acronym substrings', () => {
	assert.equal(rankSearch([{ text: 'Calculator', keywords: ['calc'] }], 'ca')[0].text, 'Calculator');
	assert.deepEqual(rankSearch([{ text: 'redesign', keywords: [] }], 'RED'), []);
});

test('validates sub-lab routes and falls back without changing legacy slugs', () => {
	const articles = [{ slug: 'maze-algorithms' }];
	assert.deepEqual(resolveArchiveTarget(projects, articles, 'operating-system', 'lab-5'), {
		id: 'explorer',
		slug: 'operating-system',
		lab: 'lab-5',
	});
	assert.deepEqual(resolveArchiveTarget(projects, articles, 'operating-system', 'missing'), {
		id: 'explorer',
		slug: 'operating-system',
	});
	assert.deepEqual(resolveArchiveTarget(projects, articles, 'maze-algorithms', 'lab-5'), {
		id: 'reader',
		slug: 'maze-algorithms',
	});
	assert.equal(resolveArchiveTarget(projects, articles, 'missing', null), null);
});
