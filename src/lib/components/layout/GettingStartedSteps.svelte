<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Check, FileSpreadsheet, Plus } from 'lucide-svelte';
	import { SCHOOLS } from '$lib/components/settings/schools';
	import { appStore } from '$lib/stores/appState';
	import { isProgramUnitsSet, isValidProgramUnits } from '$lib/logic/unitCalc';
	import { cn } from '$lib/utils.js';
	import type { UniversityMode } from '$lib/schemas';

	let { onClose, onImport }: { onClose: () => void; onImport: () => void } = $props();

	const schools: { mode: UniversityMode; label: string; name: string }[] = [
		...SCHOOLS,
		{ mode: 'custom', label: 'Custom', name: 'Use your own grading rules' }
	];
	const steps = [
		{
			title: 'Which school are you from?',
			description: 'This sets your grading scale and honors rules.'
		},
		{
			title: 'How many units is your program?',
			description: 'Your curriculum or flowchart will have the total.'
		},
		{ title: 'Add your grades', description: 'Your TGPA and CGPA update as you type.' }
	];

	let step = $state(1);
	let units = $state<number | null>(
		isProgramUnitsSet($appStore) ? $appStore.totalProgramUnits : null
	);

	let mode = $derived($appStore.universitySettings.mode);
	let termCount = $derived($appStore.terms.length);

	function saveUnits() {
		if (!isValidProgramUnits(units)) return;
		appStore.setProgramUnits(units);
		step = 3;
	}

	function addFirstTerm() {
		appStore.update((state) => ({
			...state,
			terms: [{ id: crypto.randomUUID(), name: 'Term 1', courses: [] }]
		}));
		onClose();
		goto(resolve('/'));
	}
</script>

{#snippet startOption(
	Icon: typeof Plus,
	title: string,
	description: string,
	isRecommended: boolean,
	onclick: () => void
)}
	<button
		type="button"
		{onclick}
		class={cn(
			'flex w-full cursor-pointer gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none',
			isRecommended
				? 'border-primary/30 bg-primary/10 hover:bg-primary/20'
				: 'border-muted-foreground/20 bg-muted/50 hover:bg-muted/80'
		)}
	>
		<Icon size={16} class="mt-0.5 shrink-0 text-primary" />
		<span class="space-y-0.5">
			<span class="block text-sm font-semibold text-foreground">{title}</span>
			<span class="block text-xs leading-relaxed text-muted-foreground">{description}</span>
		</span>
	</button>
{/snippet}

<Dialog.Header class="space-y-3 text-left">
	<div class="flex gap-1.5 pr-8" aria-hidden="true">
		{#each steps, i}
			<span class={cn('h-1 flex-1 rounded-full', i < step ? 'bg-primary' : 'bg-muted/60')}></span>
		{/each}
	</div>

	<div class="space-y-1">
		<Dialog.Title class="text-lg font-bold sm:text-xl">
			{steps[step - 1].title}
		</Dialog.Title>
		<Dialog.Description class="text-xs text-muted-foreground">
			Step {step} of {steps.length}. {steps[step - 1].description}
		</Dialog.Description>
	</div>
</Dialog.Header>

<div class="mt-3 flex-1 space-y-2 overflow-y-auto px-1 py-1">
	{#if step === 1}
		{#each schools as school (school.mode)}
			<button
				type="button"
				aria-pressed={mode === school.mode}
				onclick={() => appStore.selectUniversity(school.mode)}
				class={cn(
					'flex w-full cursor-pointer items-center gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none',
					mode === school.mode
						? 'border-primary/50 bg-primary/10'
						: 'border-muted-foreground/20 bg-muted/50 hover:bg-muted/80'
				)}
			>
				<span class="w-14 shrink-0 text-sm font-semibold text-foreground">{school.label}</span>
				<span class="flex-1 text-xs text-muted-foreground">{school.name}</span>
				{#if mode === school.mode}
					<Check size={16} class="shrink-0 text-primary" />
				{/if}
			</button>
		{/each}

		{#if mode === 'custom'}
			<p class="pt-1 text-[11px] leading-relaxed text-muted-foreground">
				You can set your scale and honors tiers in the University section of Settings.
			</p>
		{/if}
	{:else if step === 2}
		<div class="flex items-center gap-2">
			<Input
				type="number"
				min="1"
				bind:value={units}
				placeholder="e.g. 165"
				aria-label="Total program units"
				class="h-10 w-32 border-muted-foreground/30 bg-background/50 text-center font-mono"
				onkeydown={(e) => e.key === 'Enter' && saveUnits()}
			/>
			<span class="text-sm text-muted-foreground">units</span>
		</div>
		<p class="text-[11px] leading-relaxed text-muted-foreground">
			This drives your units remaining, your best possible honors, and Unit Runway. It's different
			for every program, so we can't fill it in for you.
		</p>
		<button
			type="button"
			onclick={() => (step = 3)}
			class="cursor-pointer text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
		>
			I'm not sure yet
		</button>
	{:else}
		{#if mode === 'dlsu'}
			{@render startOption(
				FileSpreadsheet,
				'Import from ArchersHub',
				"Brings in your grade history and fills your checklist. Electives aren't included, and " +
					'some courses may not be on your flowchart, so check your terms afterward.',
				true,
				onImport
			)}
		{/if}

		{#if termCount === 0}
			{@render startOption(
				Plus,
				'Add my first term',
				'Enter your courses, units, and grades. Courses with no grade yet stay out of your GPA.',
				false,
				addFirstTerm
			)}
		{:else}
			<p class="text-xs text-muted-foreground">
				You have {termCount}
				{termCount === 1 ? 'term' : 'terms'} saved already.
			</p>
		{/if}

		<p class="pt-1 text-[11px] leading-relaxed text-muted-foreground">
			Your data stays in this browser, so keep a backup from Settings before clearing site data or
			switching devices.
		</p>
	{/if}
</div>

<Dialog.Footer class="mt-3 flex-row justify-between sm:justify-between">
	{#if step > 1}
		<Button variant="ghost" size="sm" onclick={() => (step -= 1)}>Back</Button>
	{:else}
		<span></span>
	{/if}

	{#if step === 1}
		<Button size="sm" onclick={() => (step = 2)}>Next</Button>
	{:else if step === 2}
		<Button size="sm" disabled={!isValidProgramUnits(units)} onclick={saveUnits}>Next</Button>
	{:else}
		<Button size="sm" onclick={onClose}>Done</Button>
	{/if}
</Dialog.Footer>
