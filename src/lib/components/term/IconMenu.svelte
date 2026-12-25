<script lang="ts">
	import { EllipsisVertical } from 'lucide-svelte';
	import type { ComponentProps } from 'svelte';
	import { Button, type ButtonProps } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';

	let {
		label,
		icon: Icon = EllipsisVertical,
		iconSize = 14,
		triggerClass,
		variant = 'ghost',
		size = 'icon',
		disabled,
		children,
		...contentProps
	}: ComponentProps<typeof DropdownMenu.Content> &
		Pick<ButtonProps, 'variant' | 'size' | 'disabled'> & {
			label: string;
			icon?: typeof EllipsisVertical;
			iconSize?: number;
			triggerClass?: string;
		} = $props();
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} {variant} {size} {disabled} class={triggerClass} aria-label={label}>
				<Icon size={iconSize} />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>

	<DropdownMenu.Content {...contentProps}>
		{@render children?.()}
	</DropdownMenu.Content>
</DropdownMenu.Root>
