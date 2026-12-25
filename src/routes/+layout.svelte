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
		applyTheme($themeStore);
	});
</script>

<svelte:head>
	<script>
		(function () {
			let isSoftwareRendered = true;
			try {
				const canvas = document.createElement('canvas');
				const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
				const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
				const renderer = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : '';
				isSoftwareRendered =
					/swiftshader|llvmpipe|software|basic render driver|softpipe|mesa offscreen/.test(
						renderer.toLowerCase()
					);
			} catch (e) {
				/* No WebGL at all, so the page is drawn on the CPU */
			}
			if (isSoftwareRendered) document.documentElement.classList.add('no-gpu');

			/* Restore Theme State */
			try {
				const rawTheme = localStorage.getItem('nockr_theme');
				const theme = rawTheme
					? JSON.parse(rawTheme)
					: JSON.parse(localStorage.getItem('nockr_state') || 'null')?.theme;
				if (!theme?.active) return;

				const root = document.documentElement;
				root.setAttribute('data-theme', theme.active);
				if (theme.active !== 'custom') return;

				/* mutedColor becomes --custom-muted-color */
				for (const [key, color] of Object.entries(theme.custom || {})) {
					const token = key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
					if (color) root.style.setProperty('--custom-' + token, color);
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
