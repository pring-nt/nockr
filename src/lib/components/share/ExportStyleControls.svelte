<script lang="ts">
	import { STICKER_MAX_SIZE, STICKER_MIN_SIZE, type ShareConfig } from '$lib/schemas';
	import type { PreviewBackdrop } from '$lib/constants';
	import { loadPhoto, PHOTO_DEFAULTS, type SharePhoto } from '$lib/logic/shareImage';
	import { shareStore } from '$lib/stores/shareState';
	import { THEMES } from '$lib/themes';
	import { Button } from '$lib/components/ui/button';
	import OptionSelect from '$lib/components/ui/select/option-select.svelte';
	import { toast } from 'svelte-sonner';
	import ExportPhotoControls from './ExportPhotoControls.svelte';
	import SegmentedControl from './SegmentedControl.svelte';
	import ShareControlLabel from './ShareControlLabel.svelte';
	import ShareSlider from './ShareSlider.svelte';

	const stickerThemes = THEMES.filter((theme) => theme.name !== 'custom');
	const themeNames: [string, string][] = [
		['site', 'Same as site'],
		...stickerThemes.map((theme): [string, string] => [theme.name, theme.label])
	];

	let {
		photo = $bindable(),
		backdrop = $bindable()
	}: {
		photo: SharePhoto | null;
		backdrop: PreviewBackdrop;
	} = $props();

	let photoInputEl = $state<HTMLInputElement | undefined>();

	let config = $derived($shareStore);
	let options = $derived(config.layouts[config.layout]);
	let background = $derived(
		config.background === 'photo' && !photo ? 'transparent' : config.background
	);

	function setBackground(value: ShareConfig['background']) {
		if (value === 'photo' && !photo) {
			photoInputEl?.click();
			return;
		}
		// A crop to the text would throw away most of the photo
		const format = value === 'photo' && config.format === 'sticker' ? '9:16' : config.format;
		shareStore.setConfig({ background: value, format });
	}

	async function handlePhoto(event: Event) {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;

		try {
			const url = await loadPhoto(file);
			if (photo) URL.revokeObjectURL(photo.url);
			photo = { url, ...PHOTO_DEFAULTS };
			setBackground('photo');
		} catch (err) {
			console.error('Photo failed to load:', err);
			toast.error('That photo could not be opened');
		}
	}
</script>

<!-- Look of the exported image -->
<div class="space-y-3 border-t border-border/50 pt-4">
	<SegmentedControl
		heading="Text color"
		options={['white', 'black', 'theme']}
		value={config.ink}
		onChange={(ink) => shareStore.setConfig({ ink })}
	/>
	<SegmentedControl
		heading="Text thickness"
		options={['light', 'regular', 'medium', 'bold']}
		value={config.textWeight}
		onChange={(textWeight) => shareStore.setConfig({ textWeight })}
	/>
	<SegmentedControl
		heading="Highlight"
		options={['none', 'accent', 'gradient']}
		value={config.highlight}
		onChange={(highlight) => shareStore.setConfig({ highlight })}
	/>
	<SegmentedControl
		heading="Text alignment"
		options={['left', 'center']}
		names={{ center: 'Centered' }}
		value={options.align}
		onChange={(align) => shareStore.setOptions({ align })}
	/>
	<div>
		<ShareControlLabel text="Sticker theme" />
		<OptionSelect
			label="Sticker theme"
			contentClass="max-h-72"
			options={themeNames}
			value={config.theme}
			onChange={(theme) => shareStore.setConfig({ theme: theme as ShareConfig['theme'] })}
		/>
	</div>

	<ShareSlider
		label="Text shadow"
		value={config.shadowStrength}
		onChange={(shadowStrength) => shareStore.setConfig({ shadowStrength })}
	/>

	<SegmentedControl
		heading="Format"
		options={['sticker', '9:16', '3:4', '1:1']}
		value={config.format}
		onChange={(format) => shareStore.setConfig({ format })}
	/>
	<SegmentedControl
		heading="Background"
		options={['transparent', 'theme', 'photo']}
		value={background}
		onChange={setBackground}
	/>
	<input
		bind:this={photoInputEl}
		type="file"
		accept="image/*"
		aria-label="Choose a photo"
		class="hidden"
		onchange={handlePhoto}
	/>

	{#if photo && background === 'photo'}
		<ExportPhotoControls bind:photo onChangePhoto={() => photoInputEl?.click()} />
	{/if}

	<div>
		<ShareControlLabel text="Sticker placement" />
		{#if config.format === 'sticker'}
			<p class="text-[11px] text-(--subtle)">
				Pick 9:16, 3:4, or 1:1 above to move and resize your sticker.
			</p>
		{:else}
			<div class="space-y-3 rounded-lg bg-muted/30 p-3">
				<ShareSlider
					label="Size"
					value={Math.round(config.stickerSize)}
					min={STICKER_MIN_SIZE}
					max={STICKER_MAX_SIZE}
					onChange={(stickerSize) => shareStore.setConfig({ stickerSize })}
				/>
				<ShareSlider
					label="Across"
					value={Math.round(config.stickerX)}
					onChange={(stickerX) => shareStore.setConfig({ stickerX })}
				/>
				<ShareSlider
					label="Up and down"
					value={Math.round(config.stickerY)}
					onChange={(stickerY) => shareStore.setConfig({ stickerY })}
				/>
				<div class="flex items-center justify-between gap-2">
					<p class="hidden text-[11px] text-(--subtle) sm:block">
						You can also drag it in the preview.
					</p>
					<Button
						variant="ghost"
						size="sm"
						onclick={() => shareStore.setConfig({ stickerX: 50, stickerY: 50, stickerSize: 100 })}
						class="ml-auto h-8 bg-(--highlight-low) text-xs hover:bg-(--highlight-med)"
					>
						Center
					</Button>
				</div>
			</div>
		{/if}
	</div>
</div>

{#if background === 'transparent'}
	<div class="border-t border-border/50 pt-4">
		<SegmentedControl
			heading="Preview on"
			label="Preview backdrop"
			options={['dark', 'light', 'checker']}
			value={backdrop}
			onChange={(value) => (backdrop = value)}
		/>
	</div>
{/if}
