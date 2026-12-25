<script lang="ts">
	let { text, class: className }: { text: string; class: string } = $props();

	let lastWordAt = $derived(text.lastIndexOf(' ') + 1);
</script>

<!-- Kaomoji have break points between their characters, so the last word stays whole -->
<p class="share-hero w-fit font-serif leading-[1.3] {className}">
	{text.slice(0, lastWordAt)}<span class="whitespace-nowrap">{text.slice(lastWordAt)}</span>
</p>
