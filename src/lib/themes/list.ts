interface ThemeEntry {
	name: string;
	label: string;
	isDark: boolean;
	isUniversity?: boolean;
}

const THEME_LIST = [
	{ name: 'rose-pine', label: 'Rosé Pine', isDark: true },
	{ name: 'rose-pine-dawn', label: 'Rosé Pine Dawn', isDark: false },
	{ name: 'catppuccin-mocha', label: 'Catppuccin Mocha', isDark: true },
	{ name: 'catppuccin-latte', label: 'Catppuccin Latte', isDark: false },
	{ name: 'tokyo-night', label: 'Tokyo Night', isDark: true },
	{ name: 'tokyo-light', label: 'Tokyo Light', isDark: false },
	{ name: 'gruvbox-dark', label: 'Gruvbox Dark', isDark: true },
	{ name: 'gruvbox-light', label: 'Gruvbox Light', isDark: false },
	{ name: 'atom-one-dark', label: 'Atom One Dark', isDark: true },
	{ name: 'dracula', label: 'Dracula', isDark: true },
	{ name: 'nord', label: 'Nord', isDark: true },
	{ name: 'solarized-dark', label: 'Solarized Dark', isDark: true },
	{ name: 'solarized-light', label: 'Solarized Light', isDark: false },
	{ name: 'dlsu-green-dark', label: 'DLSU Green Dark', isDark: true, isUniversity: true },
	{ name: 'dlsu-green-light', label: 'DLSU Green Light', isDark: false, isUniversity: true },
	{ name: 'admu-blue-dark', label: 'ADMU Blue Dark', isDark: true, isUniversity: true },
	{ name: 'admu-blue-light', label: 'ADMU Blue Light', isDark: false, isUniversity: true },
	{ name: 'up-maroon-dark', label: 'UP Maroon Dark', isDark: true, isUniversity: true },
	{ name: 'up-maroon-light', label: 'UP Maroon Light', isDark: false, isUniversity: true },
	{ name: 'ust-yellow-dark', label: 'UST Yellow Dark', isDark: true, isUniversity: true },
	{ name: 'ust-yellow-light', label: 'UST Yellow Light', isDark: false, isUniversity: true },
	{ name: 'custom', label: 'Custom', isDark: true }
] as const satisfies ThemeEntry[];

export interface ThemeMeta extends ThemeEntry {
	name: (typeof THEME_LIST)[number]['name'];
}

export const THEME_NAMES = THEME_LIST.map((theme) => theme.name);

/** In the order the theme picker shows them */
export const THEMES: readonly ThemeMeta[] = THEME_LIST;
