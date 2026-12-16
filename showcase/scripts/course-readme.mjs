import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { courseGroups } from '../src/lib/course-catalog.ts';

const labels = { lab: '课堂实验', design: '课程设计', materials: '课程资料' };
const begin = '<!-- COURSE-CATALOG:BEGIN -->';
const end = '<!-- COURSE-CATALOG:END -->';
const block = [
	begin,
	...courseGroups.flatMap((group) => [
		'',
		'### ' + group.title.zh,
		'',
		'| 课程 | 目录 | 性质 |',
		'| --- | --- | --- |',
		...group.courses.map(
			(course) => `| ${course.title.zh} | [\`${course.path}/\`](${course.path}/) | ${labels[course.kind]} |`
		),
	]),
	'',
	end,
].join('\n');
const file = new URL('../../README.md', import.meta.url);
const readme = readFileSync(file, 'utf8');
assert.equal(readme.split(begin).length, 2, 'Expected exactly one catalog start marker');
assert.equal(readme.split(end).length, 2, 'Expected exactly one catalog end marker');
const start = readme.indexOf(begin);
const finish = readme.indexOf(end);
assert.ok(start < finish, 'Invalid catalog marker order');
const expected = readme.slice(0, start) + block + readme.slice(finish + end.length);
if (process.argv.includes('--write')) {
	if (readme !== expected) writeFileSync(file, expected, 'utf8');
} else {
	assert.equal(readme, expected, 'Run npm run generate-course-readme to synchronize the course catalog');
}
console.log('README 课程目录同步完成。');
