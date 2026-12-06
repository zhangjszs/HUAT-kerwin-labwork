import { recordView } from './stats-client';

function report() {
	// Report the route emitted by Astro, not arbitrary URLs that reached the 404 page.
	const path = document.body.dataset.statsPath;
	if (path) recordView(path);
}

report();
window.addEventListener('pageshow', (event) => {
	if (event.persisted) report();
});
