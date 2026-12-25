<script lang="ts">
	import { MAX_COURSE_UNITS } from '$lib/schemas';
	import type { ComponentProps } from 'svelte';
	import { focusElement, type CourseFieldProps } from './courseField';
	import NumberStepper from './NumberStepper.svelte';
	import { updateCourse } from './termEdits';

	let {
		course,
		termId,
		idPrefix,
		onNavigate,
		...appearance
	}: CourseFieldProps &
		Pick<ComponentProps<typeof NumberStepper>, 'look' | 'class' | 'inputClass'> = $props();

	let minUnits = $derived(course.type === 'graded' ? 1 : 0);

	function setUnits(units: number) {
		updateCourse(termId, course.id, { units });
	}

	function clampUnits(units: number): number {
		return Math.max(minUnits, Math.min(MAX_COURSE_UNITS, units));
	}

	function handleInput(input: HTMLInputElement) {
		const typed = Math.trunc(parseFloat(input.value));
		if (!isNaN(typed)) setUnits(clampUnits(typed));
	}

	function handleBlur(input: HTMLInputElement) {
		const typed = Math.trunc(parseFloat(input.value));
		const units = isNaN(typed) ? course.units || minUnits : clampUnits(typed);
		setUnits(units);
		input.value = String(units);
	}
</script>

<NumberStepper
	{...appearance}
	id="{idPrefix}-units"
	min={minUnits}
	max={MAX_COURSE_UNITS}
	step="1"
	value={course.units}
	oninput={(e) => handleInput(e.currentTarget)}
	onblur={(e) => handleBlur(e.currentTarget)}
	onStep={(direction) => setUnits(clampUnits((course.units || 0) + direction))}
	onEnter={() => (course.type === 'credited' ? onNavigate() : focusElement(`${idPrefix}-grade`))}
/>
