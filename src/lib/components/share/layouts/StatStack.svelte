<script lang="ts">
	import type { ShareData } from '$lib/logic/share';
	import ShareHonorText from '../ShareHonorText.svelte';
	import ShareRows from '../ShareRows.svelte';
	import TrendLine from '../TrendLine.svelte';

	let { data }: { data: ShareData } = $props();
</script>

<p class="share-truncate text-[28px]">{data.heading}</p>

{#if data.gpa}
	<p class="mt-3 text-[28px]">{data.gpaLabel}</p>
	<p class="share-hero w-fit text-[104px] leading-none font-medium tracking-tight">{data.gpa}</p>
{/if}

{#if data.honor}
	<ShareHonorText
		text={data.honor}
		class="mt-1 {data.honor.length > 14 ? 'text-[52px]' : 'text-[76px]'}"
	/>
{/if}

<TrendLine points={data.trend} class="mt-6" />
<ShareRows rows={data.courses} class="mt-6" />
<ShareRows rows={data.cgpa} class="mt-5" />
