<script lang="ts">
	import { MAX_COURSE_NAME } from '$lib/schemas';
	import { appStore } from '$lib/stores/appState';
	import { getChecklistState } from '$lib/logic/checklist';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { TooltipButton } from '$lib/components/ui/tooltip-button/index.js';
	import { Popover } from 'bits-ui';
	import { ChevronLeft, ChevronRight, ClipboardList, Info, Plus, RotateCcw } from 'lucide-svelte';
	import { cn } from '$lib/utils.js';
	import { addItem } from './checklistEdits';
	import ChecklistList from './ChecklistList.svelte';
	import ChecklistPasteDialog from './ChecklistPasteDialog.svelte';
	import ChecklistToolbar from './ChecklistToolbar.svelte';

	let {
		embedded = false,
		onDragChange,
		onPlace
	}: {
		embedded?: boolean;
		onDragChange?: (isDragging: boolean) => void;
		onPlace?: () => void;
	} = $props();

	let isOpen = $derived(embedded || ($appStore.ui?.checklistPanelOpen ?? true));
	let items = $derived($appStore.courseChecklist);
	let terms = $derived($appStore.terms);
	let settings = $derived($appStore.universitySettings);

	let states = $derived(
		new Map(items.map((item) => [item.id, getChecklistState(item, terms, settings)]))
	);
	let doneCount = $derived([...states.values()].filter((s) => s.status === 'done').length);

	let newItemLabel = $state('');
	let isPasteOpen = $state(false);
	let isResetOpen = $state(false);

	function togglePanel() {
		appStore.setUi({ checklistPanelOpen: !$appStore.ui.checklistPanelOpen });
	}

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		const label = newItemLabel.trim();
		if (!label) return;
		addItem(label);
		newItemLabel = '';
	}

	function confirmReset() {
		appStore.resetChecklist();
		isResetOpen = false;
	}
</script>

<div class="relative flex h-full flex-col bg-background/20">
	<!-- Top Bar / Header -->
	<div
		class={cn(
			'flex items-center justify-between border-b border-border/40 px-3',
			embedded ? 'h-11' : 'h-14'
		)}
	>
		{#if isOpen}
			<div class="flex items-center gap-1.5 overflow-hidden">
				{#if !embedded}
					<h2 class="truncate text-xs font-semibold tracking-wider text-muted-foreground uppercase">
						Checklist
					</h2>
				{/if}
				<span class="rounded-sm bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
					{doneCount}/{items.length}
				</span>

				<!-- Note Trigger -->
				<Popover.Root>
					<Popover.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="ghost"
								size="icon"
								class="h-6 w-6 text-muted-foreground hover:text-foreground"
								aria-label="Checklist info"
							>
								<Info size={13} />
							</Button>
						{/snippet}
					</Popover.Trigger>
					<Popover.Portal>
						<Popover.Content
							data-slot="popover-content"
							side="bottom"
							align="start"
							sideOffset={4}
							class="z-50 flex w-68 origin-(--transform-origin) flex-col gap-4 rounded-md bg-popover p-3 text-xs leading-relaxed text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
						>
							<p class="font-semibold text-foreground">Your Curriculum</p>
							<p class="text-[11px] leading-normal text-muted-foreground">
								{embedded ? 'Hold a course and drag it' : 'Drag a course'} onto a term to plan it, or
								use its menu. Checks update on their own from your grades, and you can tick off anything
								you took elsewhere. Courses marked * are not counted in your GPA. The default list is
								a general preset, so change it to match your program.
							</p>
						</Popover.Content>
					</Popover.Portal>
				</Popover.Root>
			</div>

			<div class="flex items-center gap-1">
				<TooltipButton
					tooltip="Reset checklist"
					variant="ghost"
					size="icon"
					class="h-7 w-7 text-muted-foreground hover:text-foreground"
					aria-label="Reset checklist"
					onclick={() => (isResetOpen = true)}
				>
					<RotateCcw size={13} />
				</TooltipButton>

				{#if !embedded}
					<Button
						variant="ghost"
						size="icon"
						class="h-7 w-7 shrink-0"
						aria-label="Collapse checklist"
						onclick={togglePanel}
					>
						<ChevronLeft size={16} />
					</Button>
				{/if}
			</div>
		{:else}
			<div class="flex w-full justify-center">
				<TooltipButton
					tooltip="Expand checklist"
					side="right"
					variant="ghost"
					size="icon"
					class="h-8 w-8 text-muted-foreground hover:text-foreground"
					onclick={togglePanel}
					aria-label="Expand checklist"
				>
					<ChevronRight size={16} />
				</TooltipButton>
			</div>
		{/if}
	</div>

	{#if isOpen}
		<ChecklistToolbar />
		<ChecklistList {states} {onDragChange} {onPlace} />

		<!-- Add Course Input -->
		<div class="border-t border-border/40 p-3">
			<form onsubmit={handleSubmit} class="flex gap-1.5">
				<Input
					type="text"
					bind:value={newItemLabel}
					maxlength={MAX_COURSE_NAME}
					placeholder="Add a course..."
					class="h-10 bg-background/40 text-xs md:h-8"
				/>
				<Button type="submit" size="sm" class="h-10 px-3 md:h-8 md:px-2.5" aria-label="Add course">
					<Plus size={14} />
				</Button>
				<TooltipButton
					tooltip="Paste a list"
					type="button"
					variant="outline"
					size="sm"
					class="h-10 px-3 md:h-8 md:px-2.5"
					aria-label="Paste a list of courses"
					onclick={() => (isPasteOpen = true)}
				>
					<ClipboardList size={14} />
				</TooltipButton>
			</form>
		</div>
	{/if}
</div>

<ChecklistPasteDialog bind:open={isPasteOpen} />

<Dialog.Root bind:open={isResetOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Reset your checklist?</Dialog.Title>
			<Dialog.Description>
				{settings.mode === 'dlsu'
					? 'This replaces your list with the default DLSU GE courses.'
					: 'This clears your list.'} Your terms and grades stay as they are, but courses you added and
				manual checks are removed.
			</Dialog.Description>
		</Dialog.Header>

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (isResetOpen = false)}>Cancel</Button>
			<Button variant="destructive" onclick={confirmReset}>Reset checklist</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
