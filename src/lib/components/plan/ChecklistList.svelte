<script lang="ts">
	import { untrack } from 'svelte';
	import { dndzone, TRIGGERS, type DndEvent } from 'svelte-dnd-action';
	import { viewChecklist, type ChecklistDragItem, type ChecklistState } from '$lib/logic/checklist';
	import type { ChecklistItem } from '$lib/schemas';
	import { appStore } from '$lib/stores/appState';
	import { updateChecklist } from './checklistEdits';
	import ChecklistRow from './ChecklistRow.svelte';
	import { isShadowItem, matchOrder, ZONE_DEFAULTS } from './dragDrop';

	const OPEN_STATE: ChecklistState = { status: 'open', termName: null, termIndex: null };

	let {
		states,
		onDragChange,
		onPlace
	}: {
		states: Map<string, ChecklistState>;
		onDragChange?: (isDragging: boolean) => void;
		onPlace?: () => void;
	} = $props();

	let items = $derived($appStore.courseChecklist);
	let filter = $derived($appStore.ui.checklistFilter);
	let sort = $derived($appStore.ui.checklistSort);
	let visibleItems = $derived(viewChecklist(items, states, filter, sort));
	let isReorderable = $derived(filter === 'all' && sort === 'custom');

	function toDragItems(list: ChecklistItem[]): ChecklistDragItem[] {
		return list.map((item) => ({ ...item, fromChecklist: true }));
	}

	let dragItems = $state<ChecklistDragItem[]>(untrack(() => toDragItems(visibleItems)));
	let isDragging = $state(false);

	$effect(() => {
		const next = toDragItems(visibleItems);
		if (!isDragging) dragItems = next;
	});

	function handleConsider(e: CustomEvent<DndEvent<ChecklistDragItem>>) {
		isDragging = true;
		onDragChange?.(true);
		dragItems = e.detail.items;
	}

	function handleFinalize(e: CustomEvent<DndEvent<ChecklistDragItem>>) {
		const { items: dropped, info } = e.detail;
		isDragging = false;
		onDragChange?.(false);

		if (info.trigger === TRIGGERS.DROPPED_INTO_ANOTHER) onPlace?.();

		if (
			isReorderable &&
			info.trigger === TRIGGERS.DROPPED_INTO_ZONE &&
			dropped.length === items.length
		) {
			updateChecklist((current) => matchOrder(current, dropped));
		}
		dragItems = toDragItems(visibleItems);
	}
</script>

<div
	use:dndzone={{
		...ZONE_DEFAULTS,
		items: dragItems,
		dropFromOthersDisabled: true,
		delayTouchStart: 300
	}}
	onconsider={handleConsider}
	onfinalize={handleFinalize}
	class="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 text-xs md:space-y-1.5"
>
	{#each dragItems as item (item.id)}
		<div>
			<!-- The row stays in the drop slot, unseen, so the slot is exactly its height -->
			<div class="relative">
				<div class={isShadowItem(item) ? 'invisible' : ''}>
					<ChecklistRow {item} state={states.get(item.id) ?? OPEN_STATE} {onPlace} />
				</div>
				{#if isShadowItem(item)}
					<div
						class="pointer-events-none visible! absolute inset-0 rounded-lg border-2 border-dashed border-primary/50 bg-primary/10"
					></div>
				{/if}
			</div>
		</div>
	{/each}
	{#if dragItems.length === 0}
		<p class="px-1 py-6 text-center text-[11px] text-muted-foreground">
			{items.length > 0
				? 'No courses here (・_・)'
				: 'Your checklist is empty. Add a course below or import your grades (・‿・)'}
		</p>
	{/if}
</div>
