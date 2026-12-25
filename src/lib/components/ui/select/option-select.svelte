<script lang="ts">
	import { Select } from 'bits-ui';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import ChevronUpIcon from '@lucide/svelte/icons/chevron-up';
	import { cn } from '$lib/utils.js';

	interface Props {
		options: [value: string, text: string, detail?: string][];
		value: string;
		/** Shown while no option matches. Without one, the first option's text is */
		placeholder?: string;
		label?: string;
		/** Trigger classes. The default look is the export page's */
		class?: string;
		contentClass?: string;
		onChange: (value: string) => void;
	}

	let {
		options,
		value,
		placeholder,
		label,
		class: className = 'border-none bg-(--highlight-low) shadow-none hover:bg-(--highlight-med)',
		contentClass,
		onChange
	}: Props = $props();

	let triggerText = $derived.by(() => {
		const selected = options.find(([option]) => option === value);
		if (!selected) return placeholder ?? options[0]?.[1];
		const [, text, detail] = selected;
		return detail ? `${text} (${detail})` : text;
	});
</script>

<Select.Root type="single" {value} onValueChange={onChange}>
	<Select.Trigger
		data-slot="select-trigger"
		class={cn(
			"h-9 gap-1.5 rounded-md border border-input bg-transparent py-2 pr-2 pl-2.5 text-xs shadow-xs transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg:not([class*='size-'])]:size-4 flex w-full min-w-0 items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
			className
		)}
		aria-label={label}
	>
		<span class="truncate">{triggerText}</span>
		<ChevronDownIcon class="size-4 text-muted-foreground pointer-events-none" />
	</Select.Trigger>
	<Select.Portal>
		<Select.Content
			sideOffset={4}
			preventScroll
			data-slot="select-content"
			class={cn(
				'max-h-(--bits-select-content-available-height) min-w-36 rounded-md bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 relative isolate z-50 overflow-x-hidden overflow-y-auto',
				contentClass
			)}
		>
			<Select.ScrollUpButton
				class="z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4 top-0 w-full"
			>
				<ChevronUpIcon />
			</Select.ScrollUpButton>
			<Select.Viewport
				class="h-(--bits-select-anchor-height) w-full min-w-(--bits-select-anchor-width) scroll-my-1"
			>
				{#each options as [option, text, detail] (option)}
					<Select.Item
						value={option}
						label={text}
						data-slot="select-item"
						class="gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2 relative flex w-full cursor-default items-center outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0"
					>
						{#snippet children({ selected })}
							<span class="absolute end-2 flex size-3.5 items-center justify-center">
								{#if selected}
									<CheckIcon class="cn-select-item-indicator-icon" />
								{/if}
							</span>
							<span class="flex flex-1 gap-2 shrink-0 whitespace-nowrap">
								{#if detail}
									<span class="flex w-full items-center justify-between gap-4">
										<span>{text}</span>
										<span class="font-mono text-[11px] text-muted-foreground">{detail}</span>
									</span>
								{:else}
									{text}
								{/if}
							</span>
						{/snippet}
					</Select.Item>
				{/each}
			</Select.Viewport>
			<Select.ScrollDownButton
				class="z-10 flex cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4 bottom-0 w-full"
			>
				<ChevronDownIcon />
			</Select.ScrollDownButton>
		</Select.Content>
	</Select.Portal>
</Select.Root>
