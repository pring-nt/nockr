<script lang="ts">
	import type { Course, CourseType } from '$lib/schemas';
	import { courseTypeChange } from '$lib/logic/gpa';
	import { appStore } from '$lib/stores/appState';
	import { CalendarArrowUp, Trash2 } from 'lucide-svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import IconMenu from './IconMenu.svelte';
	import { deleteCourse, moveCourseTo, updateCourse } from './termEdits';

	const TYPE_OPTIONS: { value: CourseType; label: string; hint: string }[] = [
		{ value: 'graded', label: 'Graded', hint: 'Counts toward GPA and units' },
		{ value: 'non-academic', label: 'Non-academic', hint: 'Pass or fail, not in GPA' },
		{ value: 'credited', label: 'Credited', hint: 'Exempted, not in GPA' }
	];

	let { course, termId, triggerClass }: { course: Course; termId: string; triggerClass: string } =
		$props();

	let moveTargets = $derived($appStore.terms.filter((term) => term.id !== termId));
</script>

<IconMenu label="Course options" {triggerClass} align="end" class="w-56">
	{#if moveTargets.length > 0}
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<CalendarArrowUp size={14} />
				Move to term
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="max-h-64 overflow-y-auto">
				{#each moveTargets as term (term.id)}
					<DropdownMenu.Item onclick={() => moveCourseTo(course.id, termId, term.id)}>
						{term.name}
					</DropdownMenu.Item>
				{/each}
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>

		<DropdownMenu.Separator />
	{/if}

	<DropdownMenu.Label>Course type</DropdownMenu.Label>
	<DropdownMenu.RadioGroup
		value={course.type}
		onValueChange={(value) =>
			updateCourse(termId, course.id, courseTypeChange(course.units, value as CourseType))}
	>
		{#each TYPE_OPTIONS as option (option.value)}
			<DropdownMenu.RadioItem value={option.value}>
				<div class="flex flex-col">
					<span>{option.label}</span>
					<span class="text-[10px] text-muted-foreground">{option.hint}</span>
				</div>
			</DropdownMenu.RadioItem>
		{/each}
	</DropdownMenu.RadioGroup>

	<DropdownMenu.Separator />

	<DropdownMenu.Item variant="destructive" onclick={() => deleteCourse(termId, course.id)}>
		<Trash2 size={14} />
		Delete course
	</DropdownMenu.Item>
</IconMenu>
