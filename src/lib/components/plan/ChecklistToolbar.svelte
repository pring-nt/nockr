<script lang="ts">
	import type { ChecklistFilter, ChecklistSort } from '$lib/schemas';
	import { appStore } from '$lib/stores/appState';
	import IconMenu from '$lib/components/term/IconMenu.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { ArrowUpDown } from 'lucide-svelte';
	import { cn } from '$lib/utils.js';

	const FILTER_OPTIONS: { value: ChecklistFilter; label: string }[] = [
		{ value: 'all', label: 'All' },
		{ value: 'todo', label: 'To do' },
		{ value: 'planned', label: 'Planned' },
		{ value: 'done', label: 'Done' }
	];

	const SORT_OPTIONS: { value: ChecklistSort; label: string }[] = [
		{ value: 'custom', label: 'Default' },
		{ value: 'alphabetical', label: 'A–Z' },
		{ value: 'term', label: 'By term' }
	];

	let filter = $derived($appStore.ui.checklistFilter);
	let sort = $derived($appStore.ui.checklistSort);
</script>

<div class="flex items-center gap-1 border-b border-border/40 px-3 py-1.5">
	<div class="flex min-w-0 flex-1 gap-0.5" role="group" aria-label="Filter checklist">
		{#each FILTER_OPTIONS as option (option.value)}
			<button
				type="button"
				aria-pressed={filter === option.value}
				onclick={() => appStore.setUi({ checklistFilter: option.value })}
				class={cn(
					'rounded-sm px-2 py-2 text-[11px] font-medium whitespace-nowrap transition-colors md:px-1.5 md:py-1 md:text-[10px]',
					filter === option.value
						? 'bg-primary/15 text-primary'
						: 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
				)}
			>
				{option.label}
			</button>
		{/each}
	</div>

	<IconMenu
		label="Sort checklist"
		icon={ArrowUpDown}
		iconSize={13}
		triggerClass={cn(
			'h-6 w-6 shrink-0',
			sort === 'custom' ? 'text-muted-foreground' : 'text-primary'
		)}
		align="end"
		class="w-36"
	>
		<DropdownMenu.Label>Sort by</DropdownMenu.Label>
		<DropdownMenu.RadioGroup
			value={sort}
			onValueChange={(value) => appStore.setUi({ checklistSort: value as ChecklistSort })}
		>
			{#each SORT_OPTIONS as option (option.value)}
				<DropdownMenu.RadioItem value={option.value}>{option.label}</DropdownMenu.RadioItem>
			{/each}
		</DropdownMenu.RadioGroup>
	</IconMenu>
</div>
