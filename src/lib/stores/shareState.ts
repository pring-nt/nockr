import { ShareConfigSchema, type ShareConfig, type ShareLayoutOptions } from '$lib/schemas';
import { persistedStore, STORAGE_KEYS } from './persist';

function getInitialConfig(): ShareConfig {
	const defaults = ShareConfigSchema.parse({});
	if (typeof localStorage === 'undefined') return defaults;

	try {
		const saved = localStorage.getItem(STORAGE_KEYS.share);
		return ShareConfigSchema.safeParse(JSON.parse(saved || '{}')).data ?? defaults;
	} catch (e) {
		console.warn('[Nockr] Failed to load export settings:', e);
		return defaults;
	}
}

const { subscribe, update } = persistedStore(STORAGE_KEYS.share, getInitialConfig());

function setConfig(changes: Partial<ShareConfig>) {
	update((state) => ({ ...state, ...changes }));
}

function setOptions(changes: Partial<ShareLayoutOptions>) {
	update((state) => ({
		...state,
		layouts: { ...state.layouts, [state.layout]: { ...state.layouts[state.layout], ...changes } }
	}));
}

export const shareStore = { subscribe, update, setConfig, setOptions };
