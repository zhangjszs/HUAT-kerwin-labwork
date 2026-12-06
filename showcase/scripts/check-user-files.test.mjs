import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	deleteUserFile,
	emptyRecycleBin,
	loadUserFiles,
	persistUserFiles,
	restoreUserFile,
	saveUserFile,
	userFileBodyLimit,
	userFileBytes,
	userFileExportName,
	userFileLimit,
	userFilesKey,
} from '../src/components/win7/user-files.ts';

function seed(id = 'sample-id') {
	return saveUserFile([], null, 'Example', 'Content', { now: 123, idFactory: () => id });
}

test('save an empty document, then edit the same stable ID instead of duplicating', () => {
	const baseline = [];
	const created = saveUserFile(baseline, null, '  Draft  ', '', { now: 10, idFactory: () => 'note-1' });
	assert.deepEqual(created.file, {
		id: 'note-1',
		title: 'Draft',
		body: '',
		updatedAt: 10,
		deletedAt: null,
	});
	assert.equal(baseline.length, 0);
	const updated = saveUserFile(created.files, created.file.id, 'Revised', 'One\nTwo', { now: 20 });
	assert.equal(updated.file.id, created.file.id);
	assert.equal(updated.file.updatedAt, 20);
	assert.equal(updated.files.length, 1);
	assert.equal(created.file.body, '');
	assert.equal(saveUserFile(created.files, 'missing', 'Draft', 'Goodbye'), null);
	assert.equal(saveUserFile(created.files, null, 'Duplicate ID', '', { idFactory: () => created.file.id }), null);
});

test('handles UTF-8 byte boundary and rejects blank, control-containing and overlong titles', () => {
	assert.equal(userFileBytes('雪🌙'), 7);
	const limit = '雪'.repeat(Math.floor(userFileBodyLimit / 3)) + 'x'.repeat(userFileBodyLimit % 3);
	assert.equal(userFileBytes(limit), userFileBodyLimit);
	assert.ok(saveUserFile([], null, 'OK', limit, { idFactory: () => 'size-limit' }));
	assert.equal(saveUserFile([], null, 'Too big', limit + '雪'), null);
	assert.equal(saveUserFile([], null, '   ', 'Data'), null);
	assert.equal(saveUserFile([], null, 'x'.repeat(101), 'Data'), null);
	assert.equal(saveUserFile([], null, 'hello\nworld', 'Data'), null);
});

test('twenty-file cap counts the Recycle Bin; restoring or editing do not create new files', () => {
	let files = [];
	for (let index = 0; index < userFileLimit; index++) {
		const next = saveUserFile(files, null, `Title ${index}`, 'Data', {
			idFactory: () => `note-${index}`,
		});
		assert.ok(next);
		files = next.files;
	}
	assert.equal(files.length, 20);
	files = deleteUserFile(files, 'note-0', 21);
	assert.equal(saveUserFile(files, null, 'No room', ''), null);
	assert.equal(saveUserFile(files, 'note-0', 'In the bin', ''), null);
	assert.ok(saveUserFile(files, 'note-2', 'Can still edit', 'Data'));
	assert.equal(restoreUserFile(files, 'note-0', 22).length, 20);
	const emptied = emptyRecycleBin(files);
	assert.equal(emptied.length, 19);
	assert.ok(saveUserFile(emptied, null, 'Room again', 'Data'));
});

test('delete and restore preserve content; empty only removes deleted files', () => {
	const { files, file } = seed();
	const next = saveUserFile(files, null, 'Keep', 'Still here', { idFactory: () => 'keep' });
	const deleted = deleteUserFile(next.files, file.id, 456);
	assert.equal(deleted[0].deletedAt, 456);
	assert.equal(deleted[0].body, 'Content');
	assert.equal(deleteUserFile(deleted, file.id), deleted);
	const restored = restoreUserFile(deleted, file.id, 789);
	assert.equal(restored[0].deletedAt, null);
	assert.equal(restored[0].updatedAt, 789);
	assert.equal(restored[0].title, 'Example');
	assert.equal(restoreUserFile(restored, file.id), restored);
	assert.equal(emptyRecycleBin(restored), restored);
	assert.deepEqual(
		emptyRecycleBin(deleted).map((e) => e.id),
		['keep']
	);
});

test('read rejects malformed data and duplicate IDs, survives unavailable browser storage', () => {
	const { file } = seed();
	const fakeStorage = {
		getItem(key) {
			assert.equal(key, userFilesKey);
			return JSON.stringify([
				null,
				{},
				{ ...file, id: 'bad/route' },
				{ ...file, id: 'huge-file', body: '🌙'.repeat(userFileBodyLimit / 4 + 1) },
				{ ...file, id: 'notimestamp', deletedAt: 'yesterday' },
				file,
				{ ...file, body: 'Duplicate' },
			]);
		},
	};
	assert.deepEqual(loadUserFiles(fakeStorage), [file]);
	assert.deepEqual(loadUserFiles({ getItem: () => 'not JSON' }), []);
	assert.deepEqual(loadUserFiles({ getItem: () => '{}' }), []);
	const blocked = () => {
		throw new Error('storage not available');
	};
	assert.deepEqual(loadUserFiles({ getItem: blocked }), []);
	assert.equal(persistUserFiles([file], { setItem: blocked }), false);
	const writes = new Map();
	assert.equal(persistUserFiles([file], { setItem: writes.set.bind(writes) }), true);
	assert.deepEqual(loadUserFiles({ getItem: writes.get.bind(writes) }), [file]);
});

test('export always yields a local .txt name without separators or device names', () => {
	assert.equal(userFileExportName('Note.txt'), 'Note.txt');
	assert.equal(userFileExportName('实验报告'), '实验报告.txt');
	assert.equal(userFileExportName('../bad\\path'), '.._bad_path.txt');
	assert.equal(userFileExportName('CON'), '_CON.txt');
	assert.equal(userFileExportName('  '), 'Untitled.txt');
});
