import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const home = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const escaped = home.match(/data-manifest="([^"]+)"/)?.[1];
assert.ok(escaped, 'Missing content manifest');
const manifest = JSON.parse(
	escaped.replace(
		/&(?:quot|amp|lt|gt|#39);/g,
		(entity) => ({ '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&#39;': "'" })[entity]
	)
);
const courses = manifest.courseGroups.flatMap((group) => group.courses);
const projects = manifest.projects;
assert.equal(new Set(courses.map((course) => course.id)).size, courses.length);
assert.equal(new Set(projects.map((project) => project.slug)).size, projects.length);
assert.equal(courses.length, projects.length);
assert.ok(courses.length >= 28, 'WP01 baseline contains 28 course roots');
const labs = projects.flatMap((project) => project.subLabs ?? []);
assert.ok(labs.length >= 127, 'WP01 baseline contains 127 sub-labs');
assert.equal(new Set(labs.map((lab) => lab.labId)).size, labs.length);
assert.ok(labs.filter((lab) => lab.codePath).length >= 125);
for (const course of courses) {
	const project = projects.find((item) => item.slug === course.archiveSlug);
	assert.ok(project, course.id);
	assert.equal(project.courseId, course.id);
	assert.deepEqual(project.courseTitle, course.title);
	assert.equal(project.url, course.url);
	assert.equal(project.subLabs?.length ?? 0, course.labCount);
	assert.ok(existsSync(new URL('../dist' + course.url + 'index.html', import.meta.url)), course.url);
	assert.ok(existsSync(new URL('../../' + course.path + '/README.md', import.meta.url)), course.path);
}
for (const id of ['automotive-introduction', 'project-management', 'spss']) {
	const project = projects.find((item) => item.courseId === id);
	assert.equal(project?.courseType, 'materials');
	assert.equal(project?.subLabs?.length ?? 0, 0);
}
for (const [id, slug] of [
	['java-web-lab', 'huatjavaweblab'],
	['javaweb-course-design', 'forestblog-master'],
]) {
	assert.equal(projects.find((project) => project.courseId === id)?.slug, slug);
}
for (const project of projects) {
	assert.ok(Array.isArray(project.keywords));
	for (const lab of project.subLabs ?? []) {
		assert.equal(lab.labId, project.courseId + ':' + lab.id);
		assert.equal(lab.verification, 'not-run');
		if (lab.codePath)
			assert.ok(
				existsSync(new URL('../../' + lab.codePath.split('/').map(encodeURIComponent).join('/'), import.meta.url)),
				lab.codePath
			);
	}
}
console.log(`课程索引：${courses.length} 门，${labs.length} 个子实验；路由与声明路径存在。`);
