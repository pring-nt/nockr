<script lang="ts">
	import type { CourseResult } from '$lib/schemas';
	import { cn } from '$lib/utils.js';
	import type { CourseFieldProps } from './courseField';
	import { updateCourse } from './termEdits';

	const RESULTS = [
		{ value: 'passed', label: 'Passed', letter: 'P', activeClass: 'bg-primary/15 text-primary' },
		{
			value: 'failed',
			label: 'Failed',
			letter: 'F',
			activeClass: 'bg-destructive/15 text-destructive'
		}
	] as const;

	let { course, termId, idPrefix, onNavigate }: CourseFieldProps = $props();

	let buttons = $state<HTMLButtonElement[]>([]);

	function setResult(result: CourseResult) {
		updateCourse(termId, course.id, { result });
	}

	// Mirrors the grade input: Enter moves on and Escape clears. Space keeps its native toggle
	function handleKeydown(e: KeyboardEvent) {
		if (e.ctrlKey || e.metaKey || e.altKey) return;

		const key = e.key.toLowerCase();
		const typedIndex = RESULTS.findIndex(({ letter }) => letter.toLowerCase() === key);
		if (typedIndex !== -1) {
			setResult(RESULTS[typedIndex].value);
			buttons[typedIndex]?.focus();
			return;
		}

		const actions: Record<string, (() => void) | undefined> = {
			enter: onNavigate,
			escape: () => setResult('pending'),
			arrowleft: () => buttons[0]?.focus(),
			arrowright: () => buttons[1]?.focus()
		};
		const action = actions[key];
		if (!action) return;
		e.preventDefault();
		action();
	}
</script>

{#if course.type === 'credited'}
	<p class="pb-0.5 text-center text-xs leading-8 text-muted-foreground sm:leading-normal">
		Credited
	</p>
{:else}
	<div class="grid grid-cols-2 gap-1 pb-0.5" role="group" aria-label="Course result">
		{#each RESULTS as { value, label, letter, activeClass }, index (value)}
			<button
				id={index === 0 ? `${idPrefix}-grade` : undefined}
				bind:this={buttons[index]}
				type="button"
				title={label}
				aria-label={label}
				aria-pressed={course.result === value}
				onclick={() => setResult(course.result === value ? 'pending' : value)}
				onkeydown={handleKeydown}
				class={cn(
					'h-8 rounded-sm text-xs font-medium transition-colors sm:h-5',
					course.result === value
						? activeClass
						: 'text-muted-foreground/60 hover:bg-muted/50 hover:text-foreground'
				)}
			>
				{letter}
			</button>
		{/each}
	</div>
{/if}
