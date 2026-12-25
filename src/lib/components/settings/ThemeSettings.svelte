<script lang="ts">
	import { Plus, Check, Download, Upload } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { themeStore } from '$lib/stores/themeState';
	import { THEMES, THEME_TOKENS, toCssName, type ThemeMeta } from '$lib/themes';
	import {
		CustomThemeSchema,
		MAX_HEX_COLOR,
		MAX_THEME_BYTES,
		isHexColor,
		type CustomTheme
	} from '$lib/schemas';
	import { download, readPickedFile } from '$lib/files';

	let customDialogOpen = $state(false);

	// 'custom' opens the palette builder, so it gets its own card
	const presetThemes = THEMES.filter((theme) => theme.name !== 'custom');
	const generalThemes = presetThemes.filter((theme) => !theme.isUniversity);
	const themeGroups = [
		{ label: 'Dark', themes: generalThemes.filter((theme) => theme.isDark) },
		{ label: 'Light', themes: generalThemes.filter((theme) => !theme.isDark) },
		{
			label: 'University Colors',
			note: 'Inspired by school colors. Nockr is not affiliated with or endorsed by any university.',
			themes: presetThemes.filter((theme) => theme.isUniversity)
		}
	];
	const isCustomActive = $derived($themeStore.active === 'custom');
	const swatches = ['--iris', '--rose', '--foam', '--gold', '--love'];

	let customColors: CustomTheme = $state({
		...($themeStore.custom ?? CustomThemeSchema.parse({}))
	});

	function openCustomDialog() {
		customColors = { ...($themeStore.custom ?? CustomThemeSchema.parse({})) };
		customDialogOpen = true;
	}

	const colorGroups: {
		title: string;
		fields: { id: keyof CustomTheme; label: string; desc: string }[];
	}[] = [
		{
			title: 'Backgrounds & Surfaces',
			fields: [
				{ id: 'base', label: 'Base', desc: 'Main app background' },
				{ id: 'surface', label: 'Surface', desc: 'Cards, popovers, modals' },
				{ id: 'overlay', label: 'Overlay', desc: 'Muted structural backgrounds' }
			]
		},
		{
			title: 'Highlights & Borders',
			fields: [
				{ id: 'highlightLow', label: 'Highlight Low', desc: 'Borders and inputs' },
				{ id: 'highlightMed', label: 'Highlight Med', desc: 'Secondary active states' },
				{ id: 'highlightHigh', label: 'Highlight High', desc: 'Hover states' }
			]
		},
		{
			title: 'Typography',
			fields: [
				{ id: 'text', label: 'Text', desc: 'Primary foreground text' },
				{ id: 'subtle', label: 'Subtle', desc: 'Muted foreground text' },
				{ id: 'mutedColor', label: 'Muted', desc: 'Disabled or faint text' }
			]
		},
		{
			title: 'Accents & Brand',
			fields: [
				{ id: 'iris', label: 'Iris (Primary)', desc: 'Primary brand, rings, aurora center' },
				{ id: 'rose', label: 'Rose (Accent)', desc: 'Accent color, secondary aurora glow' },
				{ id: 'foam', label: 'Foam', desc: 'Tertiary aurora gradient' },
				{ id: 'love', label: 'Love', desc: 'Destructive / Error states' },
				{ id: 'gold', label: 'Gold', desc: 'Warning / Highlight states' },
				{ id: 'pine', label: 'Pine', desc: 'Success / Info states' }
			]
		}
	];

	function applyCustomTheme() {
		customColors = CustomThemeSchema.parse({ ...customColors });
		$themeStore = { active: 'custom', custom: { ...customColors } };
		customDialogOpen = false;
	}

	let fileInputEl: HTMLInputElement;

	function exportThemeCSS() {
		const vars = THEME_TOKENS.map((token) => `  --${toCssName(token)}: ${customColors[token]};`);
		const css = `[data-theme="custom"] {\n${vars.join('\n')}\n}`;
		const url = URL.createObjectURL(new Blob([css], { type: 'text/css' }));

		download(url, 'nockr-theme.css');
		URL.revokeObjectURL(url);
	}

	async function importThemeCSS(event: Event) {
		const css = await readPickedFile(
			event,
			MAX_THEME_BYTES,
			'That file is too large to be a theme.'
		);
		if (css === null) return;

		let imported = 0;
		// Matches lines like:  --base: #191724;
		for (const [, name, color] of css.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{3,8})/g)) {
			const token = THEME_TOKENS.find((key) => toCssName(key) === name);
			if (!token || !isHexColor(color)) continue;
			customColors[token] = color;
			imported += 1;
		}
		if (imported === 0) toast.error('No theme colors were found in that file.');
	}
</script>

{#snippet themeCard(theme: ThemeMeta)}
	{@const isActive = $themeStore.active === theme.name}
	<!-- data-theme scopes that theme's raw tokens to this card, so it previews any theme -->
	<button
		type="button"
		data-theme={theme.name}
		aria-pressed={isActive}
		onclick={() => ($themeStore = { ...$themeStore, active: theme.name })}
		class="relative flex flex-col gap-2 rounded-lg border p-2.5 text-left transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none {isActive
			? 'ring-2 ring-primary'
			: ''}"
		style="background: var(--base); color: var(--text); border-color: var(--highlight-med);"
	>
		<span class="flex items-center justify-between gap-2">
			<span class="truncate text-[11px] font-medium">{theme.label}</span>
			{#if isActive}
				<Check size={13} class="shrink-0" />
			{/if}
		</span>
		<span class="flex gap-1">
			{#each swatches as swatch (swatch)}
				<span class="size-3 rounded-full" style="background: var({swatch});"></span>
			{/each}
		</span>
	</button>
{/snippet}

<div class="space-y-4 text-xs">
	{#each themeGroups as group (group.label)}
		<div class="space-y-2">
			<p class="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
				{group.label}
			</p>
			{#if group.note}
				<p class="text-[11px] text-muted-foreground">{group.note}</p>
			{/if}
			<div class={['grid grid-cols-2 gap-2 lg:grid-cols-4', !group.note && 'sm:grid-cols-3']}>
				{#each group.themes as theme (theme.name)}
					{@render themeCard(theme)}
				{/each}
			</div>
		</div>
	{/each}

	<Button
		variant={isCustomActive ? 'default' : 'outline'}
		size="sm"
		onclick={openCustomDialog}
		class="h-9 gap-1.5 text-xs"
	>
		{#if isCustomActive}
			<Check size={14} />
		{:else}
			<Plus size={14} />
		{/if}
		Custom Theme
	</Button>
</div>

<Dialog.Root bind:open={customDialogOpen}>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-150">
		<Dialog.Header>
			<Dialog.Title>Build Custom Theme</Dialog.Title>
			<Dialog.Description>
				Define your exact 15-color palette. These map directly to the app's aesthetic tokens.
			</Dialog.Description>
		</Dialog.Header>

		<div class="grid grid-cols-1 gap-x-8 gap-y-6 py-4 md:grid-cols-2">
			{#each colorGroups as group (group.title)}
				<div class="space-y-4">
					<h4 class="border-b border-border pb-1 text-sm font-semibold text-foreground">
						{group.title}
					</h4>
					<div class="space-y-3">
						{#each group.fields as field (field.id)}
							<div class="flex items-center justify-between gap-3">
								<div class="space-y-0.5">
									<Label for={field.id} class="text-xs">{field.label}</Label>
									<p class="max-w-30 text-[10px] leading-tight text-muted-foreground">
										{field.desc}
									</p>
								</div>
								<div class="flex items-center gap-2">
									<div
										class="relative h-7 w-8 shrink-0 overflow-hidden rounded-sm border border-border"
									>
										<input
											type="color"
											id={field.id}
											bind:value={customColors[field.id]}
											class="absolute -top-2 -left-2 h-12 w-12 cursor-pointer border-0 p-0"
										/>
									</div>
									<Input
										bind:value={customColors[field.id]}
										maxlength={MAX_HEX_COLOR}
										class="h-7 w-20 px-2 font-mono text-[10px] uppercase"
									/>
								</div>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>

		<Dialog.Footer class="border-t border-border pt-4">
			<!-- Hidden file input triggered by the Import button -->
			<input
				bind:this={fileInputEl}
				type="file"
				accept=".css"
				class="hidden"
				onchange={importThemeCSS}
			/>

			<!-- Left side: import / export -->
			<div class="flex flex-1 gap-2">
				<Button variant="outline" size="sm" onclick={() => fileInputEl.click()}>
					<Upload size={14} class="mr-1.5" />
					Import
				</Button>
				<Button variant="outline" size="sm" onclick={exportThemeCSS}>
					<Download size={14} class="mr-1.5" />
					Export
				</Button>
			</div>

			<!-- Right side: cancel / apply -->
			<div class="flex gap-2">
				<Button variant="outline" onclick={() => (customDialogOpen = false)}>Cancel</Button>
				<Button onclick={applyCustomTheme}>Apply Custom Theme</Button>
			</div>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
