<script lang="ts">
	import { appStore } from '$lib/stores/appState';
	import { tween } from '$lib/motion';
	import { computeNonGpaUnits } from '$lib/logic/gpa';
	import { computeStanding } from '$lib/components/honors/standing';
	import { isValidProgramUnits } from '$lib/logic/unitCalc';
	import { PenLine, Check, Award, ChevronRight, Share2, Calculator } from 'lucide-svelte';
	import { Input } from '$lib/components/ui/input/index.js';
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	import { TooltipButton } from '$lib/components/ui/tooltip-button/index.js';
	import LatinHonorsModal from '$lib/components/honors/LatinHonorsModal.svelte';
	import UnitRunwayModal from '$lib/components/summary/UnitRunwayModal.svelte';
	import ProgramUnitsNotice from '$lib/components/summary/ProgramUnitsNotice.svelte';

	let standing = $derived(computeStanding($appStore));
	let nonGpaUnits = $derived(computeNonGpaUnits($appStore.terms));
	let totalProgramUnits = $derived($appStore.totalProgramUnits);
	let progressPercent = $derived(
		totalProgramUnits > 0
			? Math.min(100, Math.round((standing.unitsEarned / totalProgramUnits) * 100))
			: 0
	);

	let isEditingTotal = $state(false);
	let tempTotalUnits = $state<number>();
	let honorsModalOpen = $state(false);
	let unitCalcModalOpen = $state(false);

	function startEditing() {
		tempTotalUnits = totalProgramUnits;
		isEditingTotal = true;
	}

	function saveTotalUnits() {
		if (isValidProgramUnits(tempTotalUnits) && tempTotalUnits !== totalProgramUnits) {
			appStore.setProgramUnits(tempTotalUnits);
		}
		isEditingTotal = false;
	}
</script>

{#snippet unitStat(label: string, units: number)}
	<div class="space-y-1 sm:border-l sm:border-border/30 sm:pl-4">
		<span class="text-xs font-medium tracking-wider text-muted-foreground uppercase">{label}</span>
		<div class="gradient-text font-mono text-2xl font-semibold text-foreground sm:text-3xl">
			{units}
		</div>
	</div>
{/snippet}

{#snippet modalPill(label: string, tooltip: string, Icon: typeof Award, onclick: () => void)}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<button
					{...props}
					type="button"
					{onclick}
					class="group inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1.5 text-xs font-medium text-primary shadow-xs transition-all hover:border-primary/50 hover:bg-primary/20 hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none sm:px-3"
				>
					<Icon size={14} class="shrink-0 transition-transform group-hover:scale-110" />
					<span>{label}</span>
					<ChevronRight
						size={13}
						class="hidden opacity-70 transition-transform group-hover:translate-x-0.5 sm:block"
					/>
				</button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>
			<p>{tooltip}</p>
		</Tooltip.Content>
	</Tooltip.Root>
{/snippet}

<div class="glass flex flex-col overflow-hidden rounded-xl text-sm text-card-foreground">
	<div class="space-y-5 p-5 sm:p-6">
		<!-- Header Row with Share Action -->
		<div class="flex items-center justify-between border-b border-border/30 pb-3">
			<h2 class="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
				Academic Summary
			</h2>

			<TooltipButton
				tooltip="Export academic summary"
				href="/export"
				variant="ghost"
				size="sm"
				class="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
			>
				<Share2 size={13} />
				<span>Export Card</span>
			</TooltipButton>
		</div>

		<!-- Stats row -->
		<div class="grid grid-cols-2 items-start gap-x-4 gap-y-5 sm:grid-cols-3">
			<!-- Cumulative GPA Column -->
			<div class="col-span-2 space-y-1 sm:col-span-1">
				<span class="text-xs font-medium tracking-wider text-muted-foreground uppercase">
					Cumulative GPA
				</span>

				<div
					class="gradient-text font-mono text-4xl font-bold tracking-tight text-primary sm:text-5xl"
				>
					{standing.cgpa?.toFixed(3) ?? '—'}
				</div>
			</div>

			{@render unitStat('Earned Units', standing.unitsEarned)}
			{@render unitStat('Units Remaining', standing.remainingUnits)}
		</div>

		<!-- Parallel Modal Action Pills -->
		<div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
			{@render modalPill(
				'Honors Standing',
				'View Latin honors standing',
				Award,
				() => (honorsModalOpen = true)
			)}
			{@render modalPill(
				'Unit Runway',
				'Calculate unit runway for target honors',
				Calculator,
				() => (unitCalcModalOpen = true)
			)}
		</div>

		<!-- Progress bar row -->
		<div class="space-y-2 border-t border-border/30 pt-2">
			<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
				<div class="flex items-center gap-1.5 text-muted-foreground">
					<span>Degree Progress</span>
					<span class="font-mono font-medium text-foreground">({progressPercent}%)</span>
				</div>

				{#if isEditingTotal}
					<div class="flex items-center gap-1.5">
						<span class="text-muted-foreground">Target:</span>
						<Input
							type="number"
							bind:value={tempTotalUnits}
							class="h-7 w-16 border-primary/50 bg-background/50 px-1 py-0 text-center font-mono text-xs focus-visible:ring-1"
							min="1"
							onkeydown={(e) => e.key === 'Enter' && saveTotalUnits()}
							onblur={saveTotalUnits}
						/>
						<TooltipButton
							tooltip="Save target units"
							size="icon"
							variant="ghost"
							class="h-7 w-7 text-primary hover:bg-primary/10"
							onclick={saveTotalUnits}
						>
							<Check size={14} />
						</TooltipButton>
					</div>
				{:else}
					<div class="flex items-center gap-1.5">
						<span class="text-muted-foreground">
							Target:
							<span
								class="border-b border-dashed border-muted-foreground/50 px-0.5 pb-0.5 font-mono font-medium text-foreground"
							>
								{totalProgramUnits}
							</span>
							units
						</span>

						<TooltipButton
							tooltip="Edit target program units"
							variant="ghost"
							size="icon"
							onclick={startEditing}
							class="h-6 w-6 rounded-md text-muted-foreground hover:bg-muted/40 hover:text-foreground"
						>
							<PenLine size={13} />
						</TooltipButton>
					</div>
				{/if}
			</div>

			<div class="h-1.5 w-full overflow-hidden rounded-full bg-muted/40">
				<div
					use:tween={{ styles: { width: `${progressPercent}%` }, animateOnMount: true }}
					class="h-full rounded-full bg-primary"
					style="width: 0%"
				></div>
			</div>

			{#if nonGpaUnits > 0}
				<p class="text-[11px] text-muted-foreground">
					+{nonGpaUnits} non-GPA {nonGpaUnits === 1 ? 'unit' : 'units'}, not counted toward your
					target
				</p>
			{/if}

			<ProgramUnitsNotice class="mt-3" />
		</div>
	</div>
</div>

<LatinHonorsModal bind:open={honorsModalOpen} />
<UnitRunwayModal bind:open={unitCalcModalOpen} />
