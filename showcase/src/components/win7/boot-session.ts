export const BOOT_SESSION_KEY = 'labos-booted';

export function rememberBoot() {
	try {
		sessionStorage.setItem(BOOT_SESSION_KEY, '1');
	} catch {
		// Storage may be unavailable; keep the boot UI usable.
	}
}
