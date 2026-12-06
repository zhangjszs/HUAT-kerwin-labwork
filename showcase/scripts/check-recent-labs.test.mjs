import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	addRecentLab,
	readRecentLabs,
	recentLabKey,
	recentLabName,
	writeRecentLabs,
} from '../src/components/win7/recent-labs.ts';

const manifest = { projects: [{ slug: 'os', title: '操作系统' }], articles: [{ slug: 'maze', title: '迷宫算法' }] };
const project = { id: 'explorer', slug: 'os' };
const day = { id: 'labs', tab: 'schedule' };
const reader = { id: 'reader', slug: 'maze' };

test('keeps unique recent experiments newest first and caps at four', () => {
	const history = [{ id: 'labs', tab: 'red' }, day, project, reader];
	assert.deepEqual(addRecentLab(history, day).map(recentLabKey), [
		'labs:schedule',
		'labs:red',
		'explorer:os',
		'reader:maze',
	]);
	assert.equal(addRecentLab(history, { id: 'labs', tab: 'maze' }).length, 4);
	assert.equal(addRecentLab(history, history[0]), history);
});

test('only restores validated experiment targets and derives names from content', () => {
	const raw = [{ id: 'labs', tab: 'not-a-tab' }, { id: 'reader', slug: 'https://bad.example' }, day, day, project];
	const actual = readRecentLabs(manifest, { getItem: () => JSON.stringify(raw) });
	assert.deepEqual(actual, [day, project]);
	assert.equal(
		recentLabName(day, manifest, (_, en) => en),
		'Process scheduling'
	);
	assert.equal(
		recentLabName(project, manifest, () => ''),
		'操作系统'
	);
});

test('persistence tolerates unavailable or malformed storage', () => {
	const fail = () => {
		throw Error('unavailable');
	};
	assert.deepEqual(readRecentLabs(manifest, { getItem: fail }), []);
	assert.deepEqual(readRecentLabs(manifest, { getItem: () => '{}' }), []);
	assert.doesNotThrow(() => writeRecentLabs([day], { setItem: fail }));
});
