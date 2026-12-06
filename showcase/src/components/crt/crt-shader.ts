export const crtVertexShader = /* glsl */ `
	varying vec2 vUv;
	varying vec3 vNormalInView;
	varying vec3 vEyeInView;

	void main() {
		vUv = uv;
		vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
		vNormalInView = normalize(normalMatrix * normal);
		vEyeInView = -viewPosition.xyz;
		gl_Position = projectionMatrix * viewPosition;
	}
`;

export const crtFragmentShader = /* glsl */ `
	uniform sampler2D uDesktop;
	uniform float uScan;
	uniform float uPower;
	varying vec2 vUv;
	varying vec3 vNormalInView;
	varying vec3 vEyeInView;

	void main() {
		vec2 centered = vUv - 0.5;
		float height = max(0.012, smoothstep(0.12, 0.92, uPower));
		vec2 scanUv = vec2(vUv.x, centered.y / height + 0.5);
		float displayArea = 1.0 - smoothstep(0.49, 0.5, abs(scanUv.y - 0.5));
		vec3 desktop = texture2D(uDesktop, clamp(scanUv, 0.0, 1.0)).rgb;
		float verticalPitch = scanUv.y * 240.0;
		float scanStrength = 1.0 - smoothstep(0.18, 0.85, fwidth(verticalPitch));
		float scanline = 0.5 + 0.5 * cos(verticalPitch * 6.2831853);
		float column = scanUv.x * 320.0;
		float maskStrength = 1.0 - smoothstep(0.18, 0.85, fwidth(column));
		vec3 mask = 0.5 + 0.5 * cos(column * 6.2831853 + vec3(0.0, 2.0943951, 4.1887902));
		desktop *= 1.0 - uScan * 0.19 * scanStrength * scanline;
		desktop *= vec3(1.0) - uScan * 0.16 * maskStrength * mask;
		float edge = pow(clamp(length(centered * vec2(1.36, 1.22)), 0.0, 1.0), 2.3);
		desktop *= 1.0 - 0.54 * edge;
		float facing = clamp(dot(normalize(vNormalInView), normalize(vEyeInView)), 0.0, 1.0);
		float fresnel = pow(1.0 - facing, 2.1);
		float glintAxis = (centered.y + centered.x * 0.32 - 0.28) * 9.0;
		float glassGlint = exp(-glintAxis * glintAxis);
		vec3 reflection = vec3(0.025, 0.048, 0.066) * (fresnel + glassGlint * 0.15);
		float phosphor = smoothstep(0.01, 0.14, uPower) * (1.0 - smoothstep(0.14, 0.36, uPower));
		float filament = exp(-abs(centered.y) * 550.0) * (1.0 - smoothstep(0.42, 0.49, abs(centered.x)));
		vec3 color = vec3(0.006, 0.009, 0.012) + reflection;
		color += desktop * displayArea * smoothstep(0.13, 0.42, uPower);
		color += vec3(0.81, 0.90, 1.0) * filament * phosphor;
		gl_FragColor = vec4(color, 1.0);
		#include <colorspace_fragment>
	}
`;
