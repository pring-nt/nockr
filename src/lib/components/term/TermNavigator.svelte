<script lang="ts">
	import { appStore } from '$lib/stores/appState';
	import {
		ArrowLeftRight,
		Plus,
		GraduationCap,
		ChevronLeft,
		ChevronRight,
		LayoutGrid,
		Eye
	} from 'lucide-svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import TermCard from '$lib/components/term/TermCard.svelte';
	import TermReorderButton from '$lib/components/term/TermReorderButton.svelte';
	import { addTerm, deleteTerm } from '$lib/components/term/termEdits';
	import { tick } from 'svelte';
	import { enter, enterStagger } from '$lib/motion';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { smoothScroll } from '$lib/actions/smoothScroll';

	const VIEW_MODES = [
		{ mode: 'focus', label: 'Focus', Icon: Eye },
		{ mode: 'grid', label: 'All', Icon: LayoutGrid }
	] as const;

	// The first scroll waits longer, for the page to finish laying out
	const FIRST_SCROLL_DELAY_MS = 100;
	const SCROLL_DELAY_MS = 50;

	let terms = $derived($appStore.terms);
	let viewMode = $derived($appStore.ui?.cardViewMode ?? 'focus');

	// Active term derived directly from SvelteKit's reactive page.url
	let urlTermId = $derived(page.url.searchParams.get('termId'));
	let activeTerm = $derived(terms.find((term) => term.id === urlTermId) ?? terms.at(0));
	let activeTermId = $derived(activeTerm?.id ?? null);
	let activeTermIndex = $derived(terms.findIndex((term) => term.id === activeTermId));

	// Update URL parameter via SvelteKit router without full page reloads
	function setTerm(id: string | null) {
		const target = id ? `?termId=${id}` : page.url.pathname;
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(target, { replaceState: true, noScroll: true, keepFocus: true });
	}

	// Track initial load to prevent browser scroll restoration conflicts
	let isInitialLoad = $state(true);

	// Scroll active item into view when term or view mode changes
	$effect(() => {
		const id = activeTermId;
		const isGrid = viewMode === 'grid';
		const hasExplicitUrlTermId = Boolean(page.url.searchParams.get('termId'));

		if (!id) return;

		if (isGrid && !hasExplicitUrlTermId) {
			isInitialLoad = false;
			return;
		}

		const behavior = isInitialLoad ? 'auto' : 'smooth';
		const delay = isInitialLoad ? FIRST_SCROLL_DELAY_MS : SCROLL_DELAY_MS;

		function scrollToActive() {
			const element = document.getElementById(isGrid ? `term-card-${id}` : `term-pill-${id}`);
			element?.scrollIntoView({ behavior, block: isGrid ? 'start' : 'nearest', inline: 'nearest' });
			isInitialLoad = false;
		}

		tick().then(() => setTimeout(scrollToActive, delay));
	});

	function addAndShowTerm() {
		setTerm(addTerm());
	}

	function removeTerm(id: string) {
		if (activeTermId === id) {
			const neighbor = terms[activeTermIndex - 1] ?? terms[activeTermIndex + 1];
			setTerm(neighbor?.id ?? null);
		}
		deleteTerm(id);
	}

	function stepTerm(direction: -1 | 1) {
		const target = terms[activeTermIndex + direction];
		if (target) setTerm(target.id);
	}
</script>

{#if terms.length === 0}
	<!-- Empty State -->
	<div class="glass mt-8 space-y-3 rounded-xl border-border/30 px-4 py-12 text-center">
		<div
			class="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary"
		>
			<GraduationCap size={20} />
		</div>
		<div>
			<p class="font-medium text-foreground">No terms added yet</p>
			<p class="mt-0.5 text-xs text-muted-foreground">
				Add your first academic term to start tracking grades
			</p>
		</div>
		<Button onclick={addAndShowTerm} variant="default" size="sm" class="mt-4 gap-2">
			<Plus size={16} /> Add Term
		</Button>
	</div>
{:else}
	<!-- Pill Nav + View Toggle -->
	<div class="flex flex-col justify-between gap-4 pt-2 sm:flex-row sm:items-center">
		<div
			use:smoothScroll
			class="flex flex-1 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent items-center gap-2 overflow-x-auto overscroll-x-contain pb-2 max-sm:[scrollbar-width:none]!"
		>
			{#each terms as term (term.id)}
				<button
					id="term-pill-{term.id}"
					onclick={() => {
						setTerm(String(term.id));
						appStore.setUi({ cardViewMode: 'focus' });
					}}
					class="shrink-0 rounded-md px-4 py-1.5 text-sm font-medium transition-all
                  {activeTermId === term.id && viewMode === 'focus'
						? 'bg-primary text-primary-foreground shadow-sm'
						: 'bg-muted/50 text-muted-foreground hover:bg-muted'}"
				>
					{term.name}
				</button>
			{/each}
		</div>

		<div
			class="flex shrink-0 items-center gap-1 self-start rounded-lg border border-border/40 bg-muted/30 p-1 sm:self-auto"
		>
			{#each VIEW_MODES as { mode, label, Icon } (mode)}
				<Button
					variant={viewMode === mode ? 'secondary' : 'ghost'}
					size="sm"
					class="h-7 px-2.5"
					onclick={() => appStore.setUi({ cardViewMode: mode })}
				>
					<Icon size={14} class="mr-1.5" />
					<span class="text-xs">{label}</span>
				</Button>
			{/each}
			<TermReorderButton
				variant="ghost"
				size="icon"
				class="h-7 w-7 text-muted-foreground hover:text-foreground"
				aria-label="Reorder terms"
				title="Reorder terms"
			>
				<ArrowLeftRight size={14} />
			</TermReorderButton>
		</div>
	</div>

	<!-- Focus View -->
	{#if viewMode === 'focus' && activeTerm}
		<div class="space-y-4">
			<div class="flex items-center justify-between px-1 text-xs text-muted-foreground">
				<Button
					variant="ghost"
					size="sm"
					onclick={() => stepTerm(-1)}
					disabled={activeTermIndex <= 0}
					class="h-7 gap-1 px-2"
				>
					<ChevronLeft size={14} /> Prev
				</Button>
				<span class="font-medium">
					Term {activeTermIndex + 1} of {terms.length}
				</span>
				<Button
					variant="ghost"
					size="sm"
					onclick={() => stepTerm(1)}
					disabled={activeTermIndex >= terms.length - 1}
					class="h-7 gap-1 px-2"
				>
					Next <ChevronRight size={14} />
				</Button>
			</div>

			{#key activeTermId}
				{@const term = activeTerm}
				<div use:enter>
					<TermCard {term} onDelete={() => removeTerm(term.id)} />
				</div>
			{/key}
		</div>

		<!-- Grid View -->
	{:else if viewMode === 'grid'}
		<div use:enterStagger class="space-y-6">
			{#each terms as term (term.id)}
				<div id="term-card-{term.id}" class="scroll-mt-20">
					<TermCard {term} onDelete={() => removeTerm(term.id)} />
				</div>
			{/each}
		</div>
	{/if}

	<!-- Add Term -->
	<Button
		onclick={addAndShowTerm}
		variant="ghost"
		class="glass mt-4 w-full gap-2 border border-border/30 py-5 text-foreground hover:bg-muted/30"
	>
		<Plus size={16} />
		Add Another Term
	</Button>
{/if}
