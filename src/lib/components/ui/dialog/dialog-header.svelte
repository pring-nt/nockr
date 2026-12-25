<script lang="ts">
	import { cn } from '$lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();
</script>

<div data-slot="dialog-header" class={cn('gap-2 flex flex-col', className)} {...restProps}>
	{@render children?.()}
</div>
