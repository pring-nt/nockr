<script lang="ts">
	import { Minus, Plus } from 'lucide-svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { cn } from '$lib/utils.js';

	/** `row` suits the term list, `card` the smaller planner cards, `field` a form */
	const LOOKS = {
		row: {
			frame: 'focus-within:border-primary border-transparent sm:border-border',
			button: 'sm:h-5 sm:w-5',
			iconSize: 12,
			input: 'text-sm',
			invalidInput: 'text-destructive'
		},
		card: {
			frame: 'focus-within:border-primary border-border/60',
			button: 'md:h-4 md:w-4',
			iconSize: 11,
			input: 'text-xs',
			invalidInput: 'font-semibold text-destructive'
		},
		field: {
			frame: 'h-10 w-full rounded-md border border-input bg-background px-2 pb-0',
			button: 'size-7 text-muted-foreground hover:bg-muted active:scale-95 sm:size-8',
			iconSize: 16,
			input: 'font-mono text-sm font-bold text-foreground',
			invalidInput: 'text-destructive'
		}
	};

	interface Props extends Pick<
		HTMLInputAttributes,
		'id' | 'min' | 'max' | 'step' | 'value' | 'placeholder' | 'oninput' | 'onfocus' | 'onblur'
	> {
		look: keyof typeof LOOKS;
		class?: string;
		inputClass?: string;
		isInvalid?: boolean;
		/** What the buttons change, for screen readers */
		buttonLabel?: string;
		onStep: (direction: -1 | 1) => void;
		onEnter?: () => void;
		onEscape?: () => void;
	}

	let {
		look,
		class: frameClass,
		inputClass,
		isInvalid = false,
		buttonLabel,
		onStep,
		onEnter,
		onEscape,
		...field
	}: Props = $props();

	let style = $derived(LOOKS[look]);

	function handleKeydown(e: KeyboardEvent) {
		const actions: Record<string, (() => void) | undefined> = {
			Enter: onEnter,
			ArrowUp: () => onStep(1),
			ArrowDown: () => onStep(-1),
			Escape: onEscape
		};
		const action = actions[e.key];
		if (!action) return;
		e.preventDefault();
		action();
	}
</script>

{#snippet stepButton(direction: -1 | 1)}
	{@const Icon = direction < 0 ? Minus : Plus}
	{@const action = direction < 0 ? 'Decrease' : 'Increase'}
	<button
		type="button"
		tabindex="-1"
		onclick={() => onStep(direction)}
		aria-label={buttonLabel && `${action} ${buttonLabel}`}
		class={cn(
			'flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-muted-foreground/50 transition-colors hover:bg-muted/50 hover:text-foreground',
			style.button
		)}
	>
		<Icon size={style.iconSize} />
	</button>
{/snippet}

<div
	class={cn(
		'flex items-center justify-between border-b pb-0.5 transition-colors',
		isInvalid ? 'border-destructive' : style.frame,
		frameClass
	)}
>
	{@render stepButton(-1)}
	<input
		class={cn(
			'w-full bg-transparent p-0 text-center focus:outline-none',
			style.input,
			inputClass,
			isInvalid && style.invalidInput
		)}
		type="number"
		id={field.id}
		min={field.min}
		max={field.max}
		step={field.step}
		value={field.value}
		placeholder={field.placeholder}
		oninput={field.oninput}
		onfocus={field.onfocus}
		onblur={field.onblur}
		onkeydown={handleKeydown}
	/>
	{@render stepButton(1)}
</div>
