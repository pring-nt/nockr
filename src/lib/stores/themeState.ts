import { ThemeSettingsSchema, type ThemeSettings } from '$lib/schemas';
import { persistedStore, STORAGE_KEYS } from './persist';

const DEFAULT_THEME: ThemeSettings = ThemeSettingsSchema.parse({});

function readTheme(json: unknown): ThemeSettings | null {
	return ThemeSettingsSchema.safeParse(json).data ?? null;
}

/** Themes used to be saved inside the app state, so an old one is moved to its own key */
function migrateLegacyTheme(): ThemeSettings | null {
	const state = JSON.parse(localStorage.getItem(STORAGE_KEYS.state) || 'null') as {
		theme?: unknown;
	} | null;
	const theme = readTheme(state?.theme);
	if (theme) localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
	return theme;
}

function getInitialTheme(): ThemeSettings {
	if (typeof localStorage === 'undefined') return DEFAULT_THEME;

	try {
		const saved = readTheme(JSON.parse(localStorage.getItem(STORAGE_KEYS.theme) || 'null'));
		return saved ?? migrateLegacyTheme() ?? DEFAULT_THEME;
	} catch (e) {
		console.warn('[Nockr] Failed to load theme state:', e);
		return DEFAULT_THEME;
	}
}

function createThemeStore() {
	const { syncTabs, ...store } = persistedStore(STORAGE_KEYS.theme, getInitialTheme());
	syncTabs(() => DEFAULT_THEME, readTheme);
	return store;
}

export const themeStore = createThemeStore();
