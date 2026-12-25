<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import CheckIcon from '@lucide/svelte/icons/check';
	import type { Snippet } from 'svelte';

	let { value, children: label }: { value: string; children: Snippet } = $props();
</script>

<DropdownMenuPrimitive.RadioItem
	{value}
	data-slot="dropdown-menu-radio-item"
	class="gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-8 [&_svg:not([class*='size-'])]:size-4 relative flex cursor-default items-center outline-hidden select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0"
>
	{#snippet children({ checked })}
		<span class="absolute right-2 flex items-center justify-center pointer-events-none">
			{#if checked}
				<CheckIcon />
			{/if}
		</span>
		{@render label()}
	{/snippet}
</DropdownMenuPrimitive.RadioItem>
