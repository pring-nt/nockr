<script lang="ts">
	import type { Course } from '$lib/schemas';
	import CourseMenu from './CourseMenu.svelte';
	import CourseNameInput from './CourseNameInput.svelte';
	import CourseResultControl from './CourseResultControl.svelte';
	import GradeStepper from './GradeStepper.svelte';
	import UnitsStepper from './UnitsStepper.svelte';

	const GRADE_CELL = 'col-start-2 row-start-2 sm:col-start-3 sm:row-start-1';

	let { course, termId, onNavigate }: { course: Course; termId: string; onNavigate: () => void } =
		$props();

	let field = $derived({ course, termId, idPrefix: `course-${course.id}`, onNavigate });
</script>

<div
	class="grid grid-cols-[1fr_1fr_32px] items-center gap-x-2 rounded-lg border border-(--highlight-med)/60 bg-(--overlay)/40 px-2.5 pt-2 pb-1 sm:grid-cols-[1fr_80px_100px_36px] sm:gap-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
>
	<CourseNameInput
		{...field}
		class="col-span-2 col-start-1 row-start-1 w-full min-w-0 truncate border-b border-transparent bg-transparent pb-0.5 text-sm leading-tight font-medium text-foreground transition-colors focus:border-primary focus:outline-none sm:col-span-1 sm:border-border sm:leading-normal sm:font-normal"
	/>

	<UnitsStepper
		{...field}
		look="row"
		class="col-start-1 row-start-2 sm:col-start-2 sm:row-start-1"
		inputClass="text-foreground"
	/>

	{#if course.type === 'graded'}
		<GradeStepper {...field} look="row" class={GRADE_CELL} inputClass="text-foreground" />
	{:else}
		<div class={GRADE_CELL}>
			<CourseResultControl {...field} />
		</div>
	{/if}

	<CourseMenu
		{course}
		{termId}
		triggerClass="col-start-3 row-start-1 -my-1.5 h-8 w-8 text-muted-foreground hover:text-foreground sm:col-start-4 sm:my-0 sm:h-7 sm:w-7"
	/>
</div>
