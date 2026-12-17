// 单一课程目录注册表：只维护根目录、双语名称、分类及归档性质。
// 课程正文、关键词、子实验由 Astro 内容集合提供，不复制进注册表。
export type Localized = { zh: string; en: string };
export type CourseKind = 'lab' | 'design' | 'materials';
type Course = { path: string; title: Localized; kind: CourseKind };
type Group = { id: string; title: Localized; courses: Course[] };

export const courseGroups: Group[] = [
	{
		id: 'foundations',
		title: { zh: '计算机基础', en: 'Computer science foundations' },
		courses: [
			{ path: 'data-structures', title: { zh: '数据结构', en: 'Data structures' }, kind: 'lab' },
			{
				path: 'data-structures-course-design',
				title: { zh: '数据结构课设', en: 'Data structures project' },
				kind: 'design',
			},
			{
				path: 'algorithm-design-analysis',
				title: { zh: '算法设计与分析', en: 'Algorithm design and analysis' },
				kind: 'lab',
			},
			{ path: 'operating-system', title: { zh: '操作系统', en: 'Operating systems' }, kind: 'lab' },
			{ path: 'computer-organization', title: { zh: '计算机组成原理', en: 'Computer organization' }, kind: 'lab' },
			{ path: 'computer-network', title: { zh: '计算机网络', en: 'Computer networks' }, kind: 'lab' },
			{ path: 'compiler-principles', title: { zh: '编译原理', en: 'Compiler principles' }, kind: 'lab' },
			{ path: 'database', title: { zh: '数据库', en: 'Databases' }, kind: 'lab' },
		],
	},
	{
		id: 'data-science',
		title: { zh: '数据科学与分析', en: 'Data science and analysis' },
		courses: [
			{
				path: 'data-collection-preprocessing',
				title: { zh: '数据采集与预处理', en: 'Data collection and preprocessing' },
				kind: 'lab',
			},
			{
				path: 'data-analysis-visualization',
				title: { zh: '数据分析与可视化', en: 'Data analysis and visualization' },
				kind: 'lab',
			},
			{
				path: 'data-analysis-course-design',
				title: { zh: '数据分析课设', en: 'Data analysis project' },
				kind: 'design',
			},
			{ path: 'ml-practice', title: { zh: '机器学习实践', en: 'Applied machine learning' }, kind: 'lab' },
			{ path: 'spss', title: { zh: 'SPSS 统计分析', en: 'Statistical analysis with SPSS' }, kind: 'materials' },
		],
	},
	{
		id: 'programming',
		title: { zh: '编程语言与开发', en: 'Programming and development' },
		courses: [
			{ path: 'java-web-lab', title: { zh: 'Java 基础实验', en: 'Java programming labs' }, kind: 'lab' },
			{ path: 'school-java-homework', title: { zh: 'Java 课程作业', en: 'Java assignments' }, kind: 'lab' },
			{ path: 'java-course-design', title: { zh: 'Java 课程设计', en: 'Java course project' }, kind: 'design' },
			{ path: 'javaweb-course-design', title: { zh: 'Java Web 课设', en: 'Java web project' }, kind: 'design' },
		],
	},
	{
		id: 'systems',
		title: { zh: '系统编程', en: 'Systems programming' },
		courses: [
			{ path: 'c-course-design', title: { zh: 'C 语言课设', en: 'C programming project' }, kind: 'design' },
			{
				path: 'microcomputer-principles',
				title: { zh: '微机原理与接口', en: 'Microcomputer principles and interfaces' },
				kind: 'lab',
			},
			{
				path: 'microcomputer-course-design',
				title: { zh: '微机原理课设', en: 'Microcomputer design project' },
				kind: 'design',
			},
			{
				path: 'linux-system-application',
				title: { zh: 'Linux 系统应用', en: 'Linux system applications' },
				kind: 'lab',
			},
		],
	},
	{
		id: 'automotive',
		title: { zh: '专业特色', en: 'Automotive engineering' },
		courses: [
			{
				path: 'automotive-introduction',
				title: { zh: '汽车概论 A', en: 'Introduction to automobiles A' },
				kind: 'materials',
			},
			{
				path: 'intelligent-connected-vehicle',
				title: { zh: '智能网联汽车技术', en: 'Intelligent connected vehicles' },
				kind: 'materials',
			},
			{
				path: 'intelligent-connected-vehicle-course-design',
				title: { zh: '智能网联汽车课设', en: 'Intelligent connected vehicle project' },
				kind: 'design',
			},
		],
	},
	{
		id: 'other',
		title: { zh: '其他专业课程', en: 'Other courses' },
		courses: [
			{ path: 'embedded-systems', title: { zh: '嵌入式系统', en: 'Embedded systems' }, kind: 'lab' },
			{ path: 'android-mobile-development', title: { zh: 'Android 开发', en: 'Android development' }, kind: 'lab' },
			{ path: 'software-engineering', title: { zh: '软件工程', en: 'Software engineering' }, kind: 'lab' },
			{ path: 'project-management', title: { zh: '项目管理', en: 'Project management' }, kind: 'materials' },
		],
	},
];

type Archive = { id: string; data: { repoPath: string; subLabs?: readonly { id: string }[] } };

export function buildCourseCatalog(archives: readonly Archive[]) {
	const byRoot = new Map<string, Archive>();
	const registered = new Set<string>();
	for (const group of courseGroups) {
		for (const course of group.courses) {
			if (registered.has(course.path)) throw new Error('Duplicate course: ' + course.path);
			registered.add(course.path);
		}
	}
	const slugs = new Set<string>();
	for (const archive of archives) {
		const root = archive.data.repoPath.split('/')[0];
		if (!registered.has(root)) throw new Error('Unregistered course: ' + root);
		if (byRoot.has(root)) throw new Error('Duplicate course archive: ' + root);
		if (slugs.has(archive.id)) throw new Error('Duplicate archive slug: ' + archive.id);
		const labs = archive.data.subLabs ?? [];
		if (new Set(labs.map((lab) => lab.id)).size !== labs.length) throw new Error('Duplicate sub-lab ID: ' + archive.id);
		byRoot.set(root, archive);
		slugs.add(archive.id);
	}
	return courseGroups.map((group) => ({
		...group,
		courses: group.courses.map((course) => {
			const archive = byRoot.get(course.path);
			if (!archive) throw new Error('Missing course archive: ' + course.path);
			return {
				...course,
				id: course.path,
				archiveSlug: archive.id,
				url: `/projects/${archive.id}/`,
				labCount: archive.data.subLabs?.length ?? 0,
			};
		}),
	}));
}

export type CourseCatalog = ReturnType<typeof buildCourseCatalog>;
