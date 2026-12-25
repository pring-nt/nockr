import { CustomThemeSchema, type CustomTheme, type ThemeSettings } from '$lib/schemas';

export { THEMES, type ThemeMeta } from './list';

/** In the order the tokens are declared, which is also the order themes are exported in */
export const THEME_TOKENS = Object.keys(CustomThemeSchema.shape) as (keyof CustomTheme)[];

/** The CSS name of a token, so `highlightLow` is `highlight-low` */
export function toCssName(token: keyof CustomTheme): string {
	return token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/** Apply a theme to the document root */
export function applyTheme({ active, custom }: ThemeSettings): void {
	if (typeof document === 'undefined') return; // SSR guard

	const root = document.documentElement;
	root.setAttribute('data-theme', active);

	for (const token of THEME_TOKENS) {
		const color = active === 'custom' ? custom?.[token] : undefined;
		// A null value removes the property, which clears what an earlier custom theme set
		root.style.setProperty(`--custom-${toCssName(token)}`, color ?? null);
	}
}
