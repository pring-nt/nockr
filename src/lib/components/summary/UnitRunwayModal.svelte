<script lang="ts">
	import { appStore } from '$lib/stores/appState';
	import { calcAtGrade, generateGradeSteps } from '$lib/logic/unitCalc';
	import { gradedCourses, isPassingGrade } from '$lib/logic/gpa';
	import { computeStanding, projectBestCGPA } from '$lib/components/honors/standing';
	import NumberStepper from '$lib/components/term/NumberStepper.svelte';
	import ProgramUnitsNotice from '$lib/components/summary/ProgramUnitsNotice.svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import OptionSelect from '$lib/components/ui/select/option-select.svelte';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import type { HonorTier } from '$lib/schemas';
	import { cn } from '$lib/utils';
	import {
		Calculator,
		CircleCheck,
		CircleX,
		GraduationCap,
		Award,
		Target,
		TriangleAlert
	} from 'lucide-svelte';

	let { open = $bindable(false) }: { open: boolean } = $props();

	const targetModes = [
		{ mode: 'honor', label: 'Honor Tier', icon: Award },
		{ mode: 'custom', label: 'Custom Target', icon: Target }
	] as const;

	let settings = $derived($appStore.universitySettings);
	let totalProgramUnits = $derived($appStore.totalProgramUnits);
	let standing = $derived(computeStanding($appStore));
	// The runway starts from the rounded CGPA, the same figure it shows
	let cgpa = $derived(Math.round((standing.cgpa ?? 0) * 1000) / 1000);
	let bestGrade = $derived(standing.bestGrade.toFixed(1));

	let honorTiers = $derived(settings.latinHonorsTiers);
	let isAscending = $derived(settings.gradeDirection === 'ascending');
	let cutoffSign = $derived(isAscending ? '≥' : '≤');

	let tierOptions = $derived(
		honorTiers.map((tier): [string, string, string] => [
			tier.id,
			tier.label,
			`${cutoffSign} ${cutoffOf(tier)}`
		])
	);

	let targetMode = $state<'honor' | 'custom'>('honor');
	let selectedHonorId = $state('');
	let customTargetInput = $state('');

	$effect(() => {
		if (honorTiers.length === 0) {
			targetMode = 'custom';
		} else if (!honorTiers.some((tier) => tier.id === selectedHonorId)) {
			selectedHonorId = honorTiers[0].id;
		}
	});

	let activeTier = $derived(honorTiers.find((tier) => tier.id === selectedHonorId));

	let targetCGPA = $derived.by<number | null>(() => {
		if (targetMode === 'honor') return activeTier ? cutoffOf(activeTier) : null;
		const parsed = parseFloat(customTargetInput);
		return isNaN(parsed) || parsed < 0 ? null : parsed;
	});

	let isDisqualifiedFromHonors = $derived(
		targetMode === 'honor' &&
			settings.latinHonorsNoFailPolicy &&
			$appStore.terms
				.flatMap((term) => gradedCourses(term.courses))
				.some((course) => !isPassingGrade(course.grade, settings))
	);

	let gradeSteps = $derived(generateGradeSteps(settings));
	let testedGrade = $state(generateGradeSteps($appStore.universitySettings)[0]);
	/** What is being typed, or null while the field isn't focused */
	let gradeDraft = $state<string | null>(null);

	$effect(() => {
		if (!gradeSteps.includes(testedGrade)) testedGrade = gradeSteps[0];
	});

	let result = $derived(
		targetCGPA === null
			? null
			: calcAtGrade(
					cgpa,
					standing.unitsEarned,
					totalProgramUnits,
					targetCGPA,
					testedGrade,
					settings,
					standing.attemptedUnits
				)
	);

	function cutoffOf(tier: HonorTier): number {
		return isAscending ? tier.lowerBound : tier.upperBound;
	}

	function handleGradeInput(value: string) {
		gradeDraft = value;
		const parsed = parseFloat(value);
		const match = gradeSteps.find((step) => Math.abs(step - parsed) < 0.001);
		if (match !== undefined) testedGrade = match;
	}

	function commitGrade() {
		const parsed = parseFloat(gradeDraft ?? '');
		gradeDraft = null;
		testedGrade = isNaN(parsed)
			? gradeSteps[0]
			: gradeSteps.reduce((nearest, step) =>
					Math.abs(step - parsed) < Math.abs(nearest - parsed) ? step : nearest
				);
	}

	function stepGrade(offset: 1 | -1) {
		const sorted = [...gradeSteps].sort((a, b) => a - b);
		const index = sorted.indexOf(testedGrade) + offset;
		testedGrade = sorted[Math.min(sorted.length - 1, Math.max(0, index))];
		if (gradeDraft !== null) gradeDraft = testedGrade.toFixed(2);
	}
</script>

{#snippet overviewStat(label: string, value: string | number, valueClass: string, total?: number)}
	<div>
		<span class="block truncate text-[10px] font-medium text-muted-foreground sm:text-[11px]">
			{label}
		</span>
		<p class={cn('text-sm font-bold sm:text-base', valueClass)}>
			{value}
			{#if total !== undefined}
				<span class="text-[10px] font-normal text-muted-foreground sm:text-xs">/ {total}</span>
			{/if}
		</p>
	</div>
{/snippet}

{#snippet unitResult(label: string, units: number, unitsClass: string)}
	<div class="rounded-md border border-border/60 bg-muted/30 p-2.5">
		<span class="text-[11px] font-medium text-muted-foreground">{label}</span>
		<div class="mt-0.5 flex items-baseline gap-1">
			<span class={cn('font-mono text-xl font-bold', unitsClass)}>{units}</span>
			<span class="text-xs text-muted-foreground">units</span>
		</div>
	</div>
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-h-[90vh] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto p-4 sm:max-w-2xl sm:p-6"
	>
		<Dialog.Header class="space-y-1 pb-1">
			<div class="flex items-center gap-2 text-primary">
				<div class="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
					<Calculator class="size-4 text-primary" />
				</div>
				<Dialog.Title class="text-base font-bold tracking-tight sm:text-lg">
					Unit Runway Calculator
				</Dialog.Title>
			</div>
			<Dialog.Description class="text-xs text-muted-foreground">
				Calculate how many units of a specific grade you can afford before dropping below your
				target CGPA.
			</Dialog.Description>
		</Dialog.Header>

		<!-- Stat Overview Ribbon -->
		<div
			class="grid grid-cols-3 gap-1.5 rounded-lg border border-border/50 bg-muted/40 p-2.5 text-xs sm:gap-2 sm:p-3"
		>
			{@render overviewStat('Current CGPA', cgpa.toFixed(3), 'text-foreground')}
			{@render overviewStat(
				'Units Completed',
				standing.unitsEarned,
				'text-foreground',
				totalProgramUnits
			)}
			{@render overviewStat('Units Remaining', standing.remainingUnits, 'text-primary')}
		</div>

		<ProgramUnitsNotice />

		{#if standing.remainingUnits <= 0}
			<div class="rounded-lg border border-primary/20 bg-primary/5 p-5 text-center">
				<GraduationCap class="mx-auto size-8 text-primary" />
				<h3 class="mt-2 text-sm font-bold text-foreground">Program Completed</h3>
				<p class="mt-1 text-xs text-muted-foreground">
					You have completed all {totalProgramUnits} program units with a final CGPA of
					<strong class="text-foreground">{cgpa.toFixed(3)}</strong>.
				</p>
			</div>
		{:else}
			<!-- Target Threshold Config Section -->
			<div class="space-y-3 rounded-lg border border-border/60 bg-background p-3 sm:p-3.5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<Label class="text-xs font-bold text-foreground">Target CGPA Threshold</Label>

					<!-- Segmented Control Mode Switch -->
					{#if honorTiers.length > 0}
						<div class="inline-flex rounded-md bg-muted p-0.5 text-xs">
							{#each targetModes as { mode, label, icon: Icon } (mode)}
								<button
									type="button"
									onclick={() => (targetMode = mode)}
									class="flex items-center gap-1 rounded-sm px-2 py-1 text-[10px] font-medium transition-all sm:px-2.5 sm:text-[11px] {targetMode ===
									mode
										? 'bg-background text-foreground shadow-xs'
										: 'text-muted-foreground hover:text-foreground'}"
								>
									<Icon class="size-3" />
									<span>{label}</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>

				<!-- Target Selection Input -->
				{#if targetMode === 'honor' && honorTiers.length > 0}
					<OptionSelect
						options={tierOptions}
						value={selectedHonorId}
						placeholder="Select Honor Tier"
						class="bg-background font-medium"
						onChange={(id) => id && (selectedHonorId = id)}
					/>
				{:else}
					<div class="flex items-center gap-2">
						<Input
							type="number"
							step="0.001"
							placeholder="e.g. 3.500"
							bind:value={customTargetInput}
							class="h-9 font-mono text-xs"
						/>
						{#if targetCGPA !== null}
							<span
								class="inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent bg-secondary px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-secondary-foreground transition-colors"
							>
								Target: {cutoffSign}
								{targetCGPA.toFixed(3)}
							</span>
						{/if}
					</div>
				{/if}
			</div>

			<!-- Non-blocking Soft Disqualification Disclaimer -->
			{#if isDisqualifiedFromHonors}
				<div
					class="flex items-start gap-2.5 rounded-lg border border-[var(--gold)]/30 bg-[var(--gold)]/10 p-3 text-xs text-[var(--gold)]"
				>
					<TriangleAlert class="mt-0.5 size-4 shrink-0 text-[var(--gold)]" />
					<div class="space-y-0.5">
						<span class="font-semibold">Honors Eligibility Notice</span>
						<p class="text-[11px] leading-relaxed opacity-90">
							Your university enforces a No-Fail Policy for Latin Honors. Because your course
							history contains a failing grade, official honors eligibility may be revoked. The
							calculations below display mathematical runway for reference.
						</p>
					</div>
				</div>
			{/if}

			<!-- Status Check 1: Missing or Invalid Target -->
			{#if targetCGPA === null || result === null}
				<div
					class="rounded-lg border border-border bg-muted/50 p-4 text-center text-xs text-muted-foreground"
				>
					Please enter a valid target CGPA to compute your unit runway.
				</div>
				<!-- Status Check 2: Target CGPA is mathematically unreachable even with perfect grades -->
			{:else if result.status === 'impossible'}
				<div
					class="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive"
				>
					<div class="flex items-center gap-2 font-bold">
						<CircleX class="size-4 shrink-0 text-destructive" />
						<span>Unreachable Target Threshold</span>
					</div>
					<p class="mt-1.5 text-[11px] leading-relaxed opacity-90">
						Even if you score a perfect <strong>{bestGrade}</strong> for all remaining
						<strong>{standing.remainingUnits} units</strong>, your maximum possible CGPA is
						<strong class="font-mono">{projectBestCGPA(cgpa, standing)?.toFixed(3)}</strong>, which
						falls short of your target of
						<strong class="font-mono">{targetCGPA.toFixed(3)}</strong>.
					</p>
				</div>
			{:else}
				<!-- Grade Stepper Input & Outcome Card -->
				<div class="space-y-3 pt-1">
					<div class="flex flex-col justify-between gap-0.5 sm:flex-row sm:items-center">
						<Label class="text-xs font-bold text-foreground">Select Course Grade</Label>
						<span class="text-[11px] text-muted-foreground">
							Assumes <strong class="text-foreground">{bestGrade}</strong> for remaining units
						</span>
					</div>

					<!-- Direct Grade Stepper Input -->
					<NumberStepper
						look="field"
						class={gradeDraft === null ? '' : 'border-primary ring-1 ring-primary'}
						buttonLabel="grade"
						step={settings.gradeStep}
						placeholder="—"
						value={gradeDraft ?? testedGrade.toFixed(2)}
						onfocus={() => (gradeDraft = testedGrade.toFixed(2))}
						oninput={(e) => handleGradeInput(e.currentTarget.value)}
						onblur={commitGrade}
						onStep={stepGrade}
					/>

					<!-- Selected Grade Outcome Card -->
					<div class="space-y-3 rounded-lg border border-border bg-card p-3.5 sm:p-4">
						<div class="flex items-center justify-between border-b border-border/50 pb-2">
							<span class="text-xs font-semibold text-muted-foreground">Tested Grade:</span>
							<span class="font-mono text-base font-bold text-foreground">
								{testedGrade.toFixed(2)}
							</span>
						</div>

						<!-- Status Detail Box -->
						{#if result.status === 'already'}
							<div
								class="rounded-md border border-primary/20 bg-primary/10 p-3 text-xs text-primary"
							>
								<div class="flex items-center gap-2 font-bold">
									<CircleCheck class="size-4 shrink-0 text-primary" />
									<span>Fully Safe Grade</span>
								</div>
								<p class="mt-1 text-[11px] opacity-90">
									Taking <strong>all remaining {standing.remainingUnits} units</strong> at grade
									<strong>{testedGrade.toFixed(2)}</strong>
									still qualifies with a projected CGPA of
									<strong class="font-mono">{result.projectedCGPA.toFixed(3)}</strong>.
								</p>
							</div>
						{:else if result.status === 'ok'}
							<div class="grid grid-cols-1 gap-2 pt-1 text-xs sm:grid-cols-2 sm:gap-3">
								{@render unitResult(
									`Max Allowed at ${testedGrade.toFixed(2)}`,
									result.maxUnits,
									'text-foreground'
								)}
								{@render unitResult(
									`Remaining Required at ${bestGrade}`,
									result.remainingAtBest,
									'text-primary'
								)}
							</div>

							<div class="flex items-center justify-between pt-1 text-xs">
								<span class="text-muted-foreground">Projected Final CGPA:</span>
								<span class="font-mono font-bold text-foreground">
									{result.projectedCGPA.toFixed(3)}
								</span>
							</div>
						{/if}
					</div>
				</div>
			{/if}
		{/if}
	</Dialog.Content>
</Dialog.Root>
