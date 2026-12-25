<script lang="ts" generics="T extends string">
	import { cn } from '$lib/utils.js';
	import ShareControlLabel from './ShareControlLabel.svelte';

	let {
		heading,
		label = heading,
		options,
		names = {},
		value,
		onChange
	}: {
		/** Shown above the control. Without one, `label` still names it for screen readers. */
		heading?: string;
		label?: string;
		options: T[];
		/** Options that read as more than their own capitalized value */
		names?: Partial<Record<T, string>>;
		value: T;
		onChange: (value: T) => void;
	} = $props();

	function nameOf(option: T): string {
		return names[option] ?? option.charAt(0).toUpperCase() + option.slice(1);
	}
</script>

{#snippet group()}
	<div
		role="group"
		aria-label={label}
		class="flex items-center gap-0.5 rounded-lg border border-border/40 bg-muted/30 p-1"
	>
		{#each options as option (option)}
			<button
				type="button"
				aria-pressed={value === option}
				onclick={() => onChange(option)}
				class={cn(
					'h-8 min-w-0 flex-1 truncate rounded-md px-1.5 text-[11px] font-medium transition-colors md:h-7',
					value === option
						? 'bg-background text-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'
				)}
			>
				{nameOf(option)}
			</button>
		{/each}
	</div>
{/snippet}

{#if heading}
	<div>
		<ShareControlLabel text={heading} />
		{@render group()}
	</div>
{:else}
	{@render group()}
{/if}
