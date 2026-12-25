<script lang="ts">
	import type { Course } from '$lib/schemas';
	import { isCourseFinished } from '$lib/logic/gpa';
	import { GripVertical } from 'lucide-svelte';
	import CourseMenu from '$lib/components/term/CourseMenu.svelte';
	import CourseNameInput from '$lib/components/term/CourseNameInput.svelte';
	import CourseResultControl from '$lib/components/term/CourseResultControl.svelte';
	import GradeStepper from '$lib/components/term/GradeStepper.svelte';
	import UnitsStepper from '$lib/components/term/UnitsStepper.svelte';
	import { cn } from '$lib/utils.js';

	let { course, termId, onNavigate }: { course: Course; termId: string; onNavigate: () => void } =
		$props();

	let isFinished = $derived(isCourseFinished(course));
	let field = $derived({ course, termId, idPrefix: `plan-course-${course.id}`, onNavigate });
</script>

<div
	class={cn(
		'group relative flex flex-col gap-2 rounded-lg border p-2.5 shadow-2xs transition-colors duration-150',
		isFinished
			? 'border-border/40 bg-muted/40 text-muted-foreground hover:border-border/70'
			: 'border-border/70 bg-card/70 text-card-foreground shadow-xs hover:border-primary/50'
	)}
>
	<div class="flex items-center gap-1.5">
		<GripVertical
			size={14}
			class="shrink-0 text-muted-foreground/40 transition-colors group-hover:text-muted-foreground"
		/>

		<CourseNameInput
			{...field}
			class={cn(
				'w-full border-b border-transparent bg-transparent text-sm transition-colors focus:border-primary focus:outline-none',
				'placeholder:text-muted-foreground/50',
				isFinished
					? 'font-medium text-muted-foreground hover:border-border/60 focus:text-foreground'
					: 'font-semibold text-foreground hover:border-border'
			)}
		/>

		<CourseMenu
			{course}
			{termId}
			triggerClass="h-8 w-8 shrink-0 text-muted-foreground/50 hover:text-foreground md:h-6 md:w-6"
		/>
	</div>

	<div class="grid grid-cols-2 gap-2 text-xs">
		<div class="flex flex-col gap-0.5">
			<span class="text-[10px] text-muted-foreground">Units</span>
			<UnitsStepper
				{...field}
				look="card"
				inputClass={isFinished ? 'text-muted-foreground' : 'font-medium text-foreground'}
			/>
		</div>

		<div class="flex flex-col gap-0.5">
			{#if course.type === 'graded'}
				<span class="text-[10px] text-muted-foreground">Grade</span>
				<GradeStepper
					{...field}
					look="card"
					inputClass={cn(
						'font-mono',
						isFinished ? 'font-medium text-foreground' : 'text-muted-foreground/60'
					)}
				/>
			{:else}
				<span class="text-[10px] text-muted-foreground">Result</span>
				<CourseResultControl {...field} />
			{/if}
		</div>
	</div>
</div>
