<script lang="ts">
	import { MAX_CHECKLIST_PASTE_CHARS } from '$lib/schemas';
	import { parseChecklistLines } from '$lib/logic/checklist';
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { addSeeds } from './checklistEdits';

	const PASTE_PLACEHOLDER = 'CCPROG1, 3\nCCPROG2, 3\nGEPCOMM';

	let { open = $bindable() }: { open: boolean } = $props();

	let pasteText = $state('');
	let pasted = $derived(parseChecklistLines(pasteText));

	function addPasted() {
		addSeeds(pasted);
		pasteText = '';
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Paste a course list</Dialog.Title>
			<Dialog.Description>
				One course per line, as a code or a code and units, like CCPROG1, 3. Courses already on your
				checklist get updated.
			</Dialog.Description>
		</Dialog.Header>

		<textarea
			bind:value={pasteText}
			maxlength={MAX_CHECKLIST_PASTE_CHARS}
			rows="8"
			aria-label="Course list"
			placeholder={PASTE_PLACEHOLDER}
			class="w-full rounded-md border border-input bg-background/40 p-2 font-mono text-xs text-foreground focus:ring-1 focus:ring-ring focus:outline-none"
		></textarea>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (open = false)}>Cancel</Button>
			<Button onclick={addPasted} disabled={pasted.length === 0}>
				Add {pasted.length}
				{pasted.length === 1 ? 'course' : 'courses'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
