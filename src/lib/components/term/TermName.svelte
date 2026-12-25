<script lang="ts">
	import { MAX_TERM_NAME, type Term } from '$lib/schemas';
	import { focusOnMount } from '$lib/actions/focusOnMount';
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	import { cn } from '$lib/utils.js';
	import { renameTerm } from './termEdits';

	let {
		term,
		class: className,
		buttonClass,
		resetOnTermChange = false
	}: {
		term: Term;
		class: string;
		buttonClass?: string;
		/** Drops a half-typed name when the term changes, such as from another tab */
		resetOnTermChange?: boolean;
	} = $props();

	let isEditing = $state(false);
	let editName = $state('');

	$effect(() => {
		if (resetOnTermChange) editName = term.name;
	});

	export function startEditing() {
		editName = term.name;
		isEditing = true;
	}

	function commitRename() {
		const name = editName.trim();
		if (name) renameTerm(term.id, name);
		isEditing = false;
	}
</script>

{#if isEditing}
	<input
		class={cn(
			'w-full border-b border-primary bg-transparent font-semibold text-foreground focus:outline-none',
			className
		)}
		bind:value={editName}
		maxlength={MAX_TERM_NAME}
		onblur={commitRename}
		onkeydown={(e) => e.key === 'Enter' && commitRename()}
		use:focusOnMount
	/>
{:else}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					class={cn(
						'cursor-pointer truncate text-left font-semibold text-foreground transition-colors hover:text-primary',
						className,
						buttonClass
					)}
					ondblclick={startEditing}
				>
					{term.name}
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>
			<p>Double-click to rename</p>
		</Tooltip.Content>
	</Tooltip.Root>
{/if}
