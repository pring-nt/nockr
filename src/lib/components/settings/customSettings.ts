import type { UniversitySettings } from '$lib/schemas';
import { appStore } from '$lib/stores/appState';

/** Any edit makes the settings custom. The cache brings them back after trying out a preset */
export function saveCustomSettings(settings: UniversitySettings) {
	const custom: UniversitySettings = { ...settings, mode: 'custom' };
	appStore.update((state) => ({
		...state,
		universitySettings: custom,
		customSettingsCache: custom
	}));
}
