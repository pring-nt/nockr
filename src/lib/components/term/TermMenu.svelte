<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Term } from '$lib/schemas';
	import { Pencil, Share2, Trash2 } from 'lucide-svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { cn } from '$lib/utils.js';
	import IconMenu from './IconMenu.svelte';

	let {
		term,
		triggerClass,
		onRename,
		onDelete
	}: { term: Term; triggerClass: string; onRename: () => void; onDelete: () => void } = $props();
</script>

<!-- Rename focuses an input, so the menu must not hand focus back to its trigger on close -->
<IconMenu
	label="Options for {term.name}"
	iconSize={15}
	triggerClass={cn('shrink-0 text-muted-foreground hover:text-foreground', triggerClass)}
	align="end"
	class="w-44"
	onCloseAutoFocus={(e) => e.preventDefault()}
>
	<DropdownMenu.Item onclick={onRename}>
		<Pencil size={14} />
		Rename
	</DropdownMenu.Item>

	<DropdownMenu.Item>
		{#snippet child({ props })}
			<a {...props} href="{resolve('/export')}?termId={term.id}">
				<Share2 size={14} />
				Export card
			</a>
		{/snippet}
	</DropdownMenu.Item>

	<DropdownMenu.Separator />

	<DropdownMenu.Item variant="destructive" onclick={onDelete}>
		<Trash2 size={14} />
		Delete term
	</DropdownMenu.Item>
</IconMenu>
