<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { dndzone, dragHandle, type DndEvent } from 'svelte-dnd-action';
	import type { ChecklistDragItem } from '$lib/logic/checklist';
	import { computeTGPA } from '$lib/logic/gpa';
	import type { Term, Course } from '$lib/schemas';
	import CourseCard from '$lib/components/plan/CourseCard.svelte';
	import { focusElement } from '$lib/components/term/courseField';
	import { addCourse, deleteTerm, updateCourses } from '$lib/components/term/termEdits';
	import TermMenu from '$lib/components/term/TermMenu.svelte';
	import TermName from '$lib/components/term/TermName.svelte';
	import TermUnits from '$lib/components/term/TermUnits.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { GripVertical, Plus } from 'lucide-svelte';
	import { cn } from '$lib/utils.js';
	import { placeItem } from './checklistEdits';
	import { isShadowItem, ZONE_DEFAULTS } from './dragDrop';

	let { term, deck = false }: { term: Term; deck?: boolean } = $props();

	let localCourses = $state<Course[]>(untrack(() => [...term.courses]));
	let termName = $state<TermName>();
	let isHovered = $state(false);
	let isDndActive = $state(false);
	let isDragOrigin = false;
	let dropZoneRef = $state<HTMLElement | null>(null);

	$effect(() => {
		if (!isDndActive) localCourses = [...term.courses];
	});

	let tgpa = $derived(computeTGPA(term));

	function isChecklistItem(item: Course): boolean {
		return 'fromChecklist' in item;
	}

	async function addAndFocusCourse() {
		const id = addCourse(term.id);
		await tick();
		if (dropZoneRef) dropZoneRef.scrollTop = dropZoneRef.scrollHeight;
		focusElement(`plan-course-${id}-name`);
	}

	function handleConsider(e: CustomEvent<DndEvent<Course>>) {
		const { trigger } = e.detail.info;
		if (trigger === 'dragStarted') isDragOrigin = true;

		// Only the origin and landing columns get a finalize, so a drag passing over has to let go here
		isDndActive = trigger !== 'draggedLeft' || isDragOrigin;

		if (trigger === 'draggedEntered') isHovered = true;
		else if (trigger === 'draggedLeft') isHovered = false;

		localCourses = e.detail.items;
	}

	function handleFinalize(e: CustomEvent<DndEvent<Course>>) {
		isHovered = false;
		isDndActive = false;
		isDragOrigin = false;

		const { items } = e.detail;
		const dropIndex = items.findIndex(isChecklistItem);
		if (dropIndex === -1) {
			localCourses = items;
			updateCourses(term.id, () => items);
			return;
		}

		localCourses = items.filter((item) => !isChecklistItem(item));
		placeItem(items[dropIndex] as unknown as ChecklistDragItem, term.id, dropIndex);
	}
</script>

<div
	class={cn(
		'relative flex h-full max-h-full shrink-0 flex-col rounded-xl border p-3 shadow-xs transition-colors duration-150',
		deck ? 'w-full' : 'w-70',
		isHovered
			? 'border-primary/60 bg-primary/10 shadow-lg ring-2 shadow-primary/5 ring-primary/40'
			: 'border-border/50 bg-background/40',
		// The deck stacks cards, so the top one has to stay opaque
		deck && 'bg-card'
	)}
>
	<!-- Column Header -->
	<div class="mb-3 shrink-0 border-b border-border/40 pb-2.5">
		<div class="flex items-start justify-between gap-1">
			{#if !deck}
				<div
					use:dragHandle
					aria-label="Drag to reorder {term.name}"
					class="mt-0.5 shrink-0 cursor-grab text-muted-foreground/40 transition-colors hover:text-muted-foreground active:cursor-grabbing"
				>
					<GripVertical size={14} />
				</div>
			{/if}

			<div class="min-w-0 flex-1">
				<TermName bind:this={termName} {term} class="text-sm" resetOnTermChange />
			</div>

			<TermMenu
				{term}
				triggerClass="h-8 w-8 md:h-6 md:w-6"
				onRename={() => termName?.startEditing()}
				onDelete={() => deleteTerm(term.id)}
			/>
		</div>

		<TermUnits {term} class="mt-1">
			{#if tgpa !== null}
				<span class="text-foreground">· TGPA {tgpa.toFixed(3)}</span>
			{/if}
		</TermUnits>
	</div>

	<!-- Draggable Drop Zone -->
	<div
		bind:this={dropZoneRef}
		use:dndzone={{
			...ZONE_DEFAULTS,
			items: localCourses,
			delayTouchStart: 350
		}}
		onconsider={handleConsider}
		onfinalize={handleFinalize}
		class="min-h-0 flex-1 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent space-y-2 overflow-y-auto p-0.5"
	>
		{#each localCourses as course (course.id)}
			<div>
				{#if isShadowItem(course)}
					<div
						class="pointer-events-none visible! h-28 w-full rounded-lg border-2 border-dashed border-primary/50 bg-primary/10 opacity-100! transition-colors duration-150 md:h-22"
						style="visibility: visible !important; opacity: 1 !important;"
					></div>
				{:else}
					<CourseCard {course} termId={term.id} onNavigate={addAndFocusCourse} />
				{/if}
			</div>
		{/each}
	</div>

	{#if localCourses.length === 0}
		<p
			class="pointer-events-none absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-[11px] text-muted-foreground"
		>
			Nothing planned yet. {deck ? 'Hold a checklist course to drag it here' : 'Drag a course here'}
			<span class="whitespace-nowrap">(・‿・)</span>
		</p>
	{/if}

	<!-- Inline Add Course Button -->
	<Button
		variant="outline"
		size="sm"
		class="mt-3 w-full shrink-0 gap-1.5 border-dashed bg-background/30 text-xs text-muted-foreground hover:bg-background/60 hover:text-foreground"
		onclick={addAndFocusCourse}
	>
		<Plus size={14} /> Add Course
	</Button>
</div>
