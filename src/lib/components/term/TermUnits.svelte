<script lang="ts">
	import {
		computeTermAttemptedUnits,
		computeTermNonGpaUnits,
		computeTermTotalUnits,
		computeTermUnitsEarned
	} from '$lib/logic/gpa';
	import type { Term } from '$lib/schemas';
	import { appStore } from '$lib/stores/appState';
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils.js';

	let {
		term,
		class: className,
		children
	}: { term: Term; class: string; children?: Snippet } = $props();

	let totalUnits = $derived(computeTermTotalUnits(term));
	let nonGpaUnits = $derived(computeTermNonGpaUnits(term));
	let earnedUnits = $derived(computeTermUnitsEarned(term, $appStore.universitySettings));
	let failedUnits = $derived(computeTermAttemptedUnits(term) - earnedUnits);
</script>

<p class={cn('font-mono text-[11px] text-muted-foreground', className)}>
	{#if failedUnits > 0}
		<span class="text-destructive" title="{failedUnits} units failed">
			{earnedUnits}/{totalUnits} earned
		</span>
	{:else}
		{totalUnits} {totalUnits === 1 ? 'unit' : 'units'}
	{/if}
	{#if nonGpaUnits > 0}
		<span title="Not counted in GPA or degree units">· +{nonGpaUnits} non-GPA</span>
	{/if}
	{@render children?.()}
</p>
