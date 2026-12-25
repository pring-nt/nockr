<script lang="ts">
	import {
		MAX_COURSE_NAME,
		MAX_COURSE_UNITS,
		type ChecklistItem,
		type CourseType
	} from '$lib/schemas';
	import { focusOnMount } from '$lib/actions/focusOnMount';
	import { appStore } from '$lib/stores/appState';
	import { courseTypeChange } from '$lib/logic/gpa';
	import type { ChecklistState } from '$lib/logic/checklist';
	import IconMenu from '$lib/components/term/IconMenu.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { CalendarPlus, CircleX, Pencil, Square, SquareCheck, Trash2 } from 'lucide-svelte';
	import { cn } from '$lib/utils.js';
	import { deleteItem, placeItem, updateItem } from './checklistEdits';

	let {
		item,
		state: itemState,
		onPlace
	}: {
		item: ChecklistItem;
		state: ChecklistState;
		onPlace?: () => void;
	} = $props();

	let terms = $derived($appStore.terms);
	let isEditing = $state(false);
	let editLabel = $state('');
	let editUnits = $state(0);

	let isDone = $derived(itemState.status === 'done');
	let minUnits = $derived(item.type === 'graded' ? 1 : 0);

	let statusLabel = $derived(
		itemState.status === 'failed' ? `Failed in ${itemState.termName}` : itemState.termName
	);

	function startEditing() {
		editLabel = item.label;
		editUnits = item.units;
		isEditing = true;
	}

	function commitEdit() {
		const label = editLabel.trim();
		if (label) {
			const units = Math.min(MAX_COURSE_UNITS, Math.trunc(editUnits) || 0);
			updateItem(item.id, { label, units: Math.max(minUnits, units) });
		}
		isEditing = false;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') commitEdit();
		else if (e.key === 'Escape') isEditing = false;
	}

	function handleBlur(e: FocusEvent) {
		const next = e.relatedTarget as Node | null;
		if (!(e.currentTarget as HTMLElement).contains(next)) commitEdit();
	}

	function placeInTerm(termId: string) {
		placeItem(item, termId);
		onPlace?.();
	}
</script>

<div
	class={cn(
		'group flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors md:gap-2 md:px-2.5 md:py-2 md:text-xs',
		isEditing ? 'cursor-auto' : 'cursor-grab active:cursor-grabbing',
		isDone && 'border-primary/30 bg-primary/5 text-foreground',
		itemState.status === 'failed' && 'border-destructive/30 bg-destructive/5 text-foreground',
		itemState.status === 'planned' && 'border-border/70 bg-card text-foreground',
		itemState.status === 'open' &&
			'border-border/50 bg-card text-muted-foreground hover:text-foreground'
	)}
>
	{#if isEditing}
		<div class="flex min-w-0 flex-1 items-center gap-2" onfocusout={handleBlur}>
			<input
				aria-label="Course name"
				class="min-w-0 flex-1 border-b border-primary bg-transparent text-xs font-medium text-foreground focus:outline-none"
				bind:value={editLabel}
				maxlength={MAX_COURSE_NAME}
				onkeydown={handleKeydown}
				use:focusOnMount={{ select: true }}
			/>
			<input
				aria-label="Units"
				type="number"
				min={minUnits}
				max={MAX_COURSE_UNITS}
				class="w-8 border-b border-primary bg-transparent text-center font-mono text-xs text-foreground focus:outline-none"
				bind:value={editUnits}
				onkeydown={handleKeydown}
			/>
		</div>
	{:else}
		<button
			type="button"
			onclick={() => updateItem(item.id, { completed: !item.completed })}
			aria-label={isDone ? 'Mark as not done' : 'Mark as done'}
			aria-pressed={isDone}
			class="shrink-0"
		>
			{#if isDone}
				<SquareCheck size={16} class="text-primary" />
			{:else if itemState.status === 'failed'}
				<CircleX size={16} class="text-destructive" />
			{:else}
				<Square size={16} class="text-muted-foreground/60" />
			{/if}
		</button>

		<div class="min-w-0 flex-1" role="presentation" ondblclick={startEditing}>
			<p class={cn('truncate leading-snug font-medium', isDone && 'line-through opacity-80')}>
				{item.label}
			</p>
			{#if statusLabel}
				<p
					class={cn(
						'mt-0.5 truncate text-[11px] md:text-[10px]',
						itemState.status === 'failed' ? 'text-destructive' : 'text-muted-foreground'
					)}
				>
					{statusLabel}
				</p>
			{/if}
		</div>

		<span
			class="shrink-0 font-mono text-xs text-muted-foreground md:text-[10px]"
			title="{item.units} {item.units === 1 ? 'unit' : 'units'}"
		>
			{item.units}{item.type === 'graded' ? '' : '*'}
		</span>

		<IconMenu
			label="Options for {item.label}"
			iconSize={13}
			triggerClass="h-8 w-8 shrink-0 text-muted-foreground/60 hover:text-foreground md:h-6 md:w-6"
			align="start"
			class="w-52"
		>
			{#if terms.length > 0}
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>
						<CalendarPlus size={14} />
						Add to term
					</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="max-h-64 overflow-y-auto">
						{#each terms as term (term.id)}
							<DropdownMenu.Item onclick={() => placeInTerm(term.id)}>{term.name}</DropdownMenu.Item
							>
						{/each}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
			{/if}

			<DropdownMenu.Item onclick={startEditing}>
				<Pencil size={14} />
				Edit
			</DropdownMenu.Item>

			<DropdownMenu.Separator />

			<DropdownMenu.Label>Course type</DropdownMenu.Label>
			<DropdownMenu.RadioGroup
				value={item.type}
				onValueChange={(value) =>
					updateItem(item.id, courseTypeChange(item.units, value as CourseType))}
			>
				<DropdownMenu.RadioItem value="graded">Graded</DropdownMenu.RadioItem>
				<DropdownMenu.RadioItem value="non-academic">Non-academic</DropdownMenu.RadioItem>
				<DropdownMenu.RadioItem value="credited">Credited</DropdownMenu.RadioItem>
			</DropdownMenu.RadioGroup>

			<DropdownMenu.Separator />

			<DropdownMenu.Item variant="destructive" onclick={() => deleteItem(item.id)}>
				<Trash2 size={14} />
				Remove from checklist
			</DropdownMenu.Item>
		</IconMenu>
	{/if}
</div>
