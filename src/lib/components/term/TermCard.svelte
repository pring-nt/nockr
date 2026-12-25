<script lang="ts">
	import type { Term } from '$lib/schemas';
	import { appStore } from '$lib/stores/appState';
	import { computeTGPA } from '$lib/logic/gpa';
	import { getDeansListTier } from '$lib/logic/honors';
	import { Plus, GraduationCap } from 'lucide-svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { focusElement } from './courseField';
	import CourseRow from './CourseRow.svelte';
	import { addCourse } from './termEdits';
	import TermMenu from './TermMenu.svelte';
	import TermName from './TermName.svelte';
	import TermUnits from './TermUnits.svelte';
	import { tick } from 'svelte';

	let { term, onDelete }: { term: Term; onDelete: () => void } = $props();

	let tgpa = $derived(computeTGPA(term));
	let deansListTier = $derived(getDeansListTier(term, tgpa, $appStore.universitySettings));
	let termName = $state<TermName>();

	async function addAndFocusCourse() {
		const id = addCourse(term.id);
		await tick();
		focusElement(`course-${id}-name`);
	}

	function focusNextCourse(courseId: string) {
		const index = term.courses.findIndex((course) => course.id === courseId);
		if (index === -1) return;

		const next = term.courses[index + 1];
		if (next) focusElement(`course-${next.id}-name`);
		else addAndFocusCourse();
	}
</script>

<div class="glass flex flex-col overflow-hidden rounded-xl text-sm text-card-foreground">
	<div class="p-3 sm:p-6 sm:pb-3">
		<div class="flex items-start justify-between gap-3">
			<div class="min-w-0 flex-1">
				<TermName
					bind:this={termName}
					{term}
					class="text-base sm:text-lg"
					buttonClass="block max-w-full"
				/>

				<TermUnits {term} class="mt-0.5" />

				{#if deansListTier}
					<p class="mt-1 flex items-center gap-1 text-[11px] font-semibold sm:text-xs">
						<GraduationCap size={13} class="shrink-0 text-primary" />
						<span class="gradient-text truncate">{deansListTier.label}</span>
					</p>
				{/if}
			</div>

			<div class="flex shrink-0 items-start gap-1">
				<div class="text-right">
					<p class="text-[10px] text-muted-foreground sm:text-xs">TGPA</p>
					<p class="gradient-text text-base font-bold text-primary sm:text-lg">
						{tgpa !== null ? tgpa.toFixed(3) : '—'}
					</p>
				</div>

				<TermMenu
					{term}
					triggerClass="h-9 w-9 sm:h-8 sm:w-8"
					onRename={() => termName?.startEditing()}
					{onDelete}
				/>
			</div>
		</div>
	</div>

	<div class="space-y-3 p-3 pt-0 sm:space-y-2 sm:p-6 sm:pt-0">
		{#if term.courses.length > 0}
			<div
				class="mb-1 grid grid-cols-[1fr_1fr_32px] gap-x-2 px-2 sm:grid-cols-[1fr_80px_100px_36px] sm:gap-2 sm:px-1"
			>
				<p class="hidden text-[11px] text-muted-foreground sm:block sm:text-xs">Course</p>
				<p class="text-center text-[11px] text-muted-foreground sm:text-xs">Units</p>
				<p class="text-center text-[11px] text-muted-foreground sm:text-xs">Grade</p>
				<span></span>
			</div>
		{/if}

		{#each term.courses as course (course.id)}
			<CourseRow {course} termId={term.id} onNavigate={() => focusNextCourse(course.id)} />
		{/each}

		<Button
			onclick={addAndFocusCourse}
			variant="ghost"
			size="sm"
			class="mt-1 h-8 w-full gap-2 text-xs text-muted-foreground hover:text-foreground sm:h-9 sm:text-sm"
		>
			<Plus size={14} />
			Add Course
		</Button>
	</div>
</div>
