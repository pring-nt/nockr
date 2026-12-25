<script lang="ts">
	import { appStore } from '$lib/stores/appState';
	import type { ComponentProps } from 'svelte';
	import type { CourseFieldProps } from './courseField';
	import NumberStepper from './NumberStepper.svelte';
	import { updateCourse } from './termEdits';

	const DEFAULT_GRADE_STEP = 0.25;

	let {
		course,
		termId,
		idPrefix,
		onNavigate,
		...appearance
	}: CourseFieldProps &
		Pick<ComponentProps<typeof NumberStepper>, 'look' | 'class' | 'inputClass'> = $props();

	let settings = $derived($appStore.universitySettings);
	let gradeStep = $derived(settings.gradeStep ?? DEFAULT_GRADE_STEP);
	let isFailingGrade = $derived(course.grade !== null && course.grade === settings.failingGrade);

	// While focused, the input shows what was typed instead of the grade fixed to two decimals
	let isFocused = $state(false);
	let typedGrade = $state('');
	let savedGrade = $derived(course.grade?.toFixed(2) ?? '');

	function setGrade(grade: number | null) {
		updateCourse(termId, course.id, { grade });
	}

	function handleFocus() {
		typedGrade = savedGrade;
		isFocused = true;
	}

	function handleBlur() {
		isFocused = false;
		if (course.grade !== null) setGrade(Number(savedGrade));
	}

	function handleInput(text: string) {
		typedGrade = text;
		if (text === '') {
			setGrade(null);
			return;
		}
		const grade = parseFloat(text);
		if (!isNaN(grade)) setGrade(grade);
	}

	function nextGrade(direction: -1 | 1): number {
		const { gradeMin, gradeMax } = settings;
		if (course.grade === null) {
			return direction > 0 ? Math.min(gradeMax, gradeMin + gradeStep) : gradeMin;
		}
		const stepsPerPoint = 1 / gradeStep;
		const stepped =
			Math.round((course.grade + direction * gradeStep) * stepsPerPoint) / stepsPerPoint;
		return Math.max(gradeMin, Math.min(gradeMax, stepped));
	}

	function stepGrade(direction: -1 | 1) {
		const text = nextGrade(direction).toFixed(2);
		setGrade(Number(text));
		typedGrade = text;
	}
</script>

<NumberStepper
	{...appearance}
	id="{idPrefix}-grade"
	min={settings.gradeMin}
	max={settings.gradeMax}
	step={gradeStep}
	placeholder="—"
	value={isFocused ? typedGrade : savedGrade}
	isInvalid={isFailingGrade}
	onfocus={handleFocus}
	oninput={(e) => handleInput(e.currentTarget.value)}
	onblur={handleBlur}
	onStep={stepGrade}
	onEnter={onNavigate}
	onEscape={() => {
		typedGrade = '';
		setGrade(null);
	}}
/>
