<script lang="ts">
	import { mergeProps } from 'bits-ui';
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	import { Button, type ButtonProps } from '$lib/components/ui/button/index.js';

	let {
		tooltip,
		side,
		...buttonProps
	}: ButtonProps & { tooltip: string; side?: 'top' | 'right' | 'bottom' } = $props();
</script>

<Tooltip.Root>
	<Tooltip.Trigger disabled={buttonProps.disabled ?? undefined}>
		{#snippet child({ props })}
			<Button {...mergeProps(props, buttonProps)} />
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content {side}>
		<p>{tooltip}</p>
	</Tooltip.Content>
</Tooltip.Root>
