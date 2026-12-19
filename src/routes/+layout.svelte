<script lang="ts">
	import './layout.css';
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import { themeStore } from '$lib/stores/themeState';
	import { applyTheme } from '$lib/themes';
	import { auroraDrift } from '$lib/motion';
	import Header from '$lib/components/layout/Header.svelte';
	import ImportModal from '$lib/components/settings/ImportModal.svelte';
	import { slottleHandoff } from '$lib/stores/slottleHandoff';

	let { children } = $props();

	let isTabbing = false;
	let areTooltipsMuted = $state(false);

	function trackTab(e: KeyboardEvent) {
		if (e.key === 'Tab') isTabbing = e.type === 'keydown';
	}

	// Closing a dialog or menu hands focus back to its opener, and that shouldn't pop its tooltip.
	// Stopping the event instead would hide it from the dialog, which then swallows the next click.
	function muteRestoredFocus(e: FocusEvent) {
		if (isTabbing || !(e.target instanceof Element)) return;
		if (!e.target.closest('[data-tooltip-trigger]')) return;

		areTooltipsMuted = true;
		setTimeout(() => (areTooltipsMuted = false));
	}

	$effect(() => {
		if ($themeStore) {
			applyTheme($themeStore);
		}
	});
</script>

<svelte:head>
	<script>
		(function () {
			try {
				const canvas = document.createElement('canvas');
				const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
				if (!gl) {
					document.documentElement.classList.add('no-gpu');
				} else {
					const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
					if (debugInfo) {
						const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL).toLowerCase();
						const softwareRenderers = [
							'swiftshader',
							'llvmpipe',
							'software',
							'basic render driver',
							'softpipe',
							'mesa offscreen'
						];
						if (softwareRenderers.some((sr) => renderer.includes(sr))) {
							document.documentElement.classList.add('no-gpu');
						}
					}
				}
			} catch (e) {
				document.documentElement.classList.add('no-gpu');
			}

			/* Restore Theme State */
			try {
				let theme = null;
				const rawTheme = localStorage.getItem('nockr_theme');
				if (rawTheme) {
					theme = JSON.parse(rawTheme);
				} else {
					const rawState = localStorage.getItem('nockr_state');
					if (rawState) {
						theme = JSON.parse(rawState)?.theme;
					}
				}

				if (!theme?.active) return;

				const root = document.documentElement;
				root.setAttribute('data-theme', theme.active);

				if (theme.active === 'custom' && theme.custom) {
					const vars = {
						base: '--custom-base',
						surface: '--custom-surface',
						overlay: '--custom-overlay',
						mutedColor: '--custom-muted-color',
						subtle: '--custom-subtle',
						text: '--custom-text',
						love: '--custom-love',
						gold: '--custom-gold',
						rose: '--custom-rose',
						pine: '--custom-pine',
						foam: '--custom-foam',
						iris: '--custom-iris',
						highlightLow: '--custom-highlight-low',
						highlightMed: '--custom-highlight-med',
						highlightHigh: '--custom-highlight-high'
					};
					for (const [key, cssVar] of Object.entries(vars)) {
						if (theme.custom[key]) {
							root.style.setProperty(cssVar, theme.custom[key]);
						}
					}
				}
			} catch (e) {}
		})();
	</script>
</svelte:head>

<Toaster />

<svelte:window onkeydown={trackTab} onkeyup={trackTab} onfocuscapture={muteRestoredFocus} />

<Tooltip.Provider delayDuration={300} disableHoverableContent disabled={areTooltipsMuted}>
	<div class="aurora-bg" use:auroraDrift>
		<div class="aurora-blob aurora-blob-primary"></div>
		<div class="aurora-blob aurora-blob-secondary"></div>
	</div>

	<div class="relative z-0 flex min-h-screen flex-col">
		<Header />

		<main class="w-full flex-1">
			{@render children()}
		</main>
	</div>

	{#if $slottleHandoff !== null}
		<ImportModal open incoming={$slottleHandoff} onClose={() => slottleHandoff.set(null)} />
	{/if}
</Tooltip.Provider>
