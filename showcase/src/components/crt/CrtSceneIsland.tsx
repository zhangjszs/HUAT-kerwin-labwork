import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { SceneProps } from './CrtScene';

const CrtScene = lazy(() => import('./CrtScene'));

function hasWebGL() {
	try {
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('webgl2');
		context?.getExtension('WEBGL_lose_context')?.loseContext();
		return Boolean(context);
	} catch {
		return false;
	}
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

export default function CrtSceneIsland(props: SceneProps & { onDisable: () => void }) {
	const { onDisable, fail } = props;
	const [didRender, setDidRender] = useState(false);
	const [eligible, setEligible] = useState(false);
	useEffect(() => {
		const wide = matchMedia('(min-width: 1024px)');
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		let supported: boolean | undefined;
		const reevaluate = () => {
			const match = wide.matches && !motion.matches && (supported ??= hasWebGL());
			setEligible(match);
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
	}, [onDisable]);
	useEffect(() => {
		if (!eligible || didRender) return;
		const timer = window.setTimeout(fail, 12000);
		return () => clearTimeout(timer);
	}, [eligible, didRender, fail]);
	if (!eligible) return null;
	return (
		<div className="crt-canvas" aria-hidden="true">
			<SceneBoundary fail={props.fail}>
				<Suspense fallback={null}>
					<CrtScene
						{...props}
						ready={() => {
							setDidRender(true);
							props.ready();
						}}
					/>
				</Suspense>
			</SceneBoundary>
		</div>
	);
}
