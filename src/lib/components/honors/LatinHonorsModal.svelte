<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Award, Sparkles, TriangleAlert, CircleCheck } from 'lucide-svelte';
	import { appStore } from '$lib/stores/appState';
	import { matchTier, isNoFailDisqualified } from '$lib/logic/honors';
	import { computeStanding, projectBestCGPA } from './standing';
	import ProgramUnitsNotice from '$lib/components/summary/ProgramUnitsNotice.svelte';

	let { open = $bindable(false) }: { open: boolean } = $props();

	let settings = $derived($appStore.universitySettings);
	let standing = $derived(computeStanding($appStore));
	let projectedCGPA = $derived(projectBestCGPA(standing.cgpa ?? 0, standing));
	let currentTier = $derived(findTier(standing.cgpa));
	let projectedTier = $derived(findTier(projectedCGPA));

	function findTier(cgpa: number | null) {
		return cgpa === null ? null : matchTier(cgpa, settings.latinHonorsTiers);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<div class="flex items-center gap-2">
				<div class="rounded-md bg-primary/10 p-2 text-primary">
					<Award size={20} />
				</div>
				<div>
					<Dialog.Title>{settings.latinHonorsLabel} Standing</Dialog.Title>
					<Dialog.Description class="text-xs">
						Based on {standing.unitsEarned} earned units of {$appStore.totalProgramUnits} total program
						units.
					</Dialog.Description>
				</div>
			</div>
		</Dialog.Header>

		<div class="space-y-4 py-3">
			<ProgramUnitsNotice />

			<!-- Current Standing Card -->
			<div class="relative overflow-hidden rounded-lg border border-border/60 bg-muted/30 p-4">
				<div class="text-xs font-medium text-muted-foreground">Current Standing</div>
				<div class="mt-1 flex items-baseline justify-between">
					<span class="gradient-text text-xl font-semibold">
						{currentTier?.label ?? 'Not Qualified Yet'}
					</span>
					<span class="font-mono text-sm text-muted-foreground">
						CGPA: <strong class="text-foreground">{standing.cgpa?.toFixed(3) ?? 'N/A'}</strong>
					</span>
				</div>

				{#if currentTier}
					<div class="mt-2 flex items-center gap-1.5 text-xs text-accent">
						<CircleCheck size={14} />
						<span>Meets requirements for {currentTier.label}</span>
					</div>
				{/if}
			</div>

			<!-- Projected Standing Card -->
			<div class="relative overflow-hidden rounded-lg border border-primary/20 bg-primary/5 p-4">
				<div class="flex items-center gap-1.5 text-xs font-medium text-primary">
					<Sparkles size={14} />
					<span>Maximum Projected Standing</span>
				</div>
				<div class="mt-1 flex items-baseline justify-between">
					<span class="gradient-text text-lg font-semibold">
						{projectedTier?.label ?? 'None Projected'}
					</span>
					<span class="font-mono text-sm text-muted-foreground">
						Max CGPA: <strong class="text-foreground">{projectedCGPA?.toFixed(3) ?? 'N/A'}</strong>
					</span>
				</div>
				<p class="mt-2 text-[11px] leading-tight text-muted-foreground">
					Assumes all {standing.remainingUnits} remaining units receive the top grade of
					<span class="font-mono text-foreground">{standing.bestGrade.toFixed(1)}</span>.
				</p>
			</div>

			<!-- Disqualification Alert -->
			{#if isNoFailDisqualified($appStore.terms, settings)}
				<div
					class="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
				>
					<TriangleAlert size={16} class="mt-0.5 shrink-0" />
					<div class="space-y-0.5">
						<span class="font-semibold">No-Fail Policy Warning</span>
						<p class="text-[11px] leading-tight opacity-90">
							One or more graded courses match your university's failing grade ({settings.failingGrade}).
							This may disqualify you from {settings.latinHonorsLabel}. Check with your registrar.
						</p>
					</div>
				</div>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
