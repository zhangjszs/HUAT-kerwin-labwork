import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const baseline = '5e9d71793407928a2f77017214e33034699d7f95f6bb4672f5737f1a5c65b3c5';
const legacyMount = 'mount.CylCUsLP.js';
const legacyImport = `import{r as a}from"./${legacyMount}";`;
const require = createRequire(import.meta.url);

/**
 * The shipped CRT chunk imports the JSX factory from the old hashed desktop
 * mount. Keep that contract when desktop features change the mount hash:
 * use the installed React factory, not a stale full copy of the desktop.
 */
export function preserveCrtRuntime() {
	return {
		name: 'labwork-crt-jsx-compat',
		apply: 'build',
		enforce: 'post',
		generateBundle: {
			order: 'post',
			handler(_options, bundle) {
				const chunks = Object.values(bundle).filter((item) => item.type === 'chunk');
				const scene = chunks.find((item) => item.name === 'CrtScene');
				const mount = chunks.find((item) => item.name === 'mount');
				if (!scene || !mount) return;

				const assetName = mount.fileName.split('/').at(-1);
				const factoryImport = /import\{(?:\w+ as )?a\}from"\.\/mount\.[^"]+\.js";/.exec(scene.code);
				if (!factoryImport || !factoryImport[0].endsWith(`"./${assetName}";`)) return;
				if (factoryImport[0] === legacyImport) return;
				const bridge = join(dirname(mount.fileName), legacyMount);
				if (bundle[bridge]) throw new Error('Cannot emit the CRT compatibility entry');

				const restored = scene.code.replace(factoryImport[0], legacyImport);
				// A genuinely new CRT build should keep its own normal Vite imports.
				if (createHash('sha256').update(restored).digest('hex') !== baseline) return;
				scene.code = restored;
				const jsx = readFileSync(
					join(dirname(require.resolve('react/package.json')), 'cjs/react-jsx-runtime.production.js'),
					'utf8'
				);
				if (!jsx.includes('exports.jsx =') || /\brequire\s*\(/.test(jsx)) {
					throw new Error('Expected a self-contained React production JSX runtime');
				}
				this.emitFile({
					type: 'asset',
					fileName: bridge,
					source:
						'const exports = {};\n' +
						jsx +
						'\nexport function r() { return exports; }\n' +
						`export async function mount(...args) { return (await import("./${assetName}")).mount(...args); }\n`,
				});
			},
		},
	};
}
