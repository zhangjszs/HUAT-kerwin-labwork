import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCourseCatalog, courseGroups } from '../src/lib/course-catalog.ts';

const roots = courseGroups.flatMap((group) => group.courses.map((course) => course.path));
const counts = [8, 4, 5, 6, 4, 11, 3, 3, 8, 6, 4, 4, 0, 5, 7, 4, 4, 3, 7, 2, 6, 0, 6, 3, 5, 5, 4, 0];
const fixtures = () =>
	roots.map((root, index) => ({
		id: root === 'java-web-lab' ? 'huatjavaweblab' : root === 'javaweb-course-design' ? 'forestblog-master' : root,
		data: {
			repoPath: root === 'javaweb-course-design' ? root + '/ForestBlog-master' : root,
			subLabs: Array.from({ length: counts[index] }, (_, i) => ({ id: 'lab-' + i })),
		},
	}));

test('matches all 28 course roots and preserves catalog order independent of archive order', () => {
	const groups = buildCourseCatalog(fixtures().reverse());
	const courses = groups.flatMap((group) => group.courses);
	assert.equal(groups.length, 6);
	assert.equal(courses.length, 28);
	assert.deepEqual(
		courses.map((course) => course.id),
		roots
	);
	assert.equal(
		courses.reduce((sum, course) => sum + course.labCount, 0),
		127
	);
});

test('uses repository root, not archive slug, for stable identity and legacy routes', () => {
	const courses = buildCourseCatalog(fixtures()).flatMap((group) => group.courses);
	assert.equal(courses.find((course) => course.id === 'java-web-lab').url, '/projects/huatjavaweblab/');
	assert.equal(courses.find((course) => course.id === 'javaweb-course-design').url, '/projects/forestblog-master/');
});

test('keeps the three material-only courses without fictional labs', () => {
	const courses = buildCourseCatalog(fixtures()).flatMap((group) => group.courses);
	for (const id of ['spss', 'automotive-introduction', 'project-management']) {
		const course = courses.find((item) => item.id === id);
		assert.equal(course.kind, 'materials');
		assert.equal(course.labCount, 0);
	}
});

test('rejects missing and unregistered course roots', () => {
	assert.throws(() => buildCourseCatalog(fixtures().slice(1)), /Missing course archive/);
	const data = fixtures();
	data[0].data.repoPath = 'unknown-root';
	assert.throws(() => buildCourseCatalog(data), /Unregistered course/);
});

test('rejects duplicate roots, slugs, and sub-lab IDs', () => {
	const duplicateRoot = fixtures();
	duplicateRoot[1].data.repoPath = duplicateRoot[0].data.repoPath;
	assert.throws(() => buildCourseCatalog(duplicateRoot), /Duplicate course archive/);
	const duplicateSlug = fixtures();
	duplicateSlug[1].id = duplicateSlug[0].id;
	assert.throws(() => buildCourseCatalog(duplicateSlug), /Duplicate archive slug/);
	const duplicateLab = fixtures();
	duplicateLab[0].data.subLabs.push(duplicateLab[0].data.subLabs[0]);
	assert.throws(() => buildCourseCatalog(duplicateLab), /Duplicate sub-lab ID/);
});
