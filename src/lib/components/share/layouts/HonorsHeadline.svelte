<script lang="ts">
	import type { ShareData } from '$lib/logic/share';
	import ShareHonorText from '../ShareHonorText.svelte';
	import ShareRows from '../ShareRows.svelte';
	import TrendLine from '../TrendLine.svelte';

	let { data }: { data: ShareData } = $props();

	let gpaLine = $derived(data.gpa ? `${data.gpaLabel} ${data.gpa}` : null);
	let headline = $derived(data.honor ?? gpaLine ?? data.heading);
	let details = $derived(
		[data.heading, data.honor ? gpaLine : null]
			.filter((part) => part && part !== headline)
			.join(' · ')
	);

	function headlineSize(length: number): string {
		if (length > 18) return 'text-[60px]';
		return length > 14 ? 'text-[80px]' : 'text-[104px]';
	}
</script>

<ShareHonorText text={headline} class={headlineSize(headline.length)} />

{#if details}
	<div class="mt-4">
		<p class="share-truncate text-[28px]">{details}</p>
	</div>
{/if}

<TrendLine points={data.trend} class="mt-6" />
<ShareRows rows={data.courses} class="mt-6" />
<ShareRows rows={data.cgpa} class="mt-5" />
