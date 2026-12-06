import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { SceneProps } from './CrtScene';

const CrtScene = lazy(() => import('./CrtScene'));

function hasWebGL(): 0 | 1 | 2 {
	for (const [kind, version] of [
		['webgl2', 2],
		['webgl', 1],
	] as const) {
		try {
			const probe = document.createElement('canvas');
			const context = kind === 'webgl2' ? probe.getContext('webgl2') : probe.getContext('webgl');
			if (context) {
				context.getExtension('WEBGL_lose_context')?.loseContext();
				return version;
			}
		} catch {
			// A blocked or unavailable WebGL2 context must not skip the WebGL1 probe.
		}
	}
	return 0;
}

class SceneBoundary extends Component<{ fail: () => void; children: ReactNode }, { failed: boolean }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch() {
		this.props.fail();
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
}

export default function CrtSceneIsland(
	props: SceneProps & { onDisable: () => void; defer: boolean; onEligibility: (available: boolean) => void }
) {
	const { onDisable, onEligibility, defer, fail, ready, ...scene } = props;
	const [didRender, setDidRender] = useState(false);
	const [eligible, setEligible] = useState(false);
	const sceneReady = useCallback(() => {
		setDidRender(true);
		ready();
	}, [ready]);
	useEffect(() => {
		const wide = matchMedia('(min-width: 1024px)');
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		let supported: ReturnType<typeof hasWebGL> | undefined;
		const reevaluate = () => {
			const match = wide.matches && !motion.matches && (supported ??= hasWebGL()) === 2; // The current Three renderer requires WebGL2.
			setEligible(match);
			onEligibility(match);
			if (!match) setDidRender(false);
			if (!match) onDisable();
		};
		reevaluate();
		wide.addEventListener('change', reevaluate);
		motion.addEventListener('change', reevaluate);
		return () => {
			wide.removeEventListener('change', reevaluate);
			motion.removeEventListener('change', reevaluate);
		};
	}, [onDisable, onEligibility]);
	useEffect(() => {
		if (defer || !eligible || didRender) return;
		const timer = window.setTimeout(fail, 12000);
		return () => clearTimeout(timer);
	}, [defer, eligible, didRender, fail]);
	if (defer || !eligible) return null;
	return (
		<div className="crt-canvas" aria-hidden="true">
			<SceneBoundary fail={props.fail}>
				<Suspense fallback={null}>
					<CrtScene {...scene} fail={fail} ready={sceneReady} />
				</Suspense>
			</SceneBoundary>
		</div>
	);
}
