<script lang="ts">
	import { MAX_COURSE_NAME } from '$lib/schemas';
	import { focusElement, type CourseFieldProps } from './courseField';
	import { updateCourse } from './termEdits';

	let {
		course,
		termId,
		idPrefix,
		class: className
	}: Omit<CourseFieldProps, 'onNavigate'> & { class: string } = $props();

	function handleKeydown(e: KeyboardEvent) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		focusElement(`${idPrefix}-units`);
	}
</script>

<input
	id="{idPrefix}-name"
	class={className}
	value={course.name}
	maxlength={MAX_COURSE_NAME}
	placeholder="Course name"
	oninput={(e) => updateCourse(termId, course.id, { name: e.currentTarget.value })}
	onkeydown={handleKeydown}
/>
