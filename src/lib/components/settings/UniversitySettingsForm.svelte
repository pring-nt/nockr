<script lang="ts">
	import OptionSelect from '$lib/components/ui/select/option-select.svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Check, Award, GraduationCap, Lock, Copy } from 'lucide-svelte';
	import { appStore } from '$lib/stores/appState';
	import { UNIVERSITY_PRESETS } from '$lib/constants';
	import type { HonorTier, UniversityMode } from '$lib/schemas';
	import { saveCustomSettings } from './customSettings';
	import HonorRules from './HonorRules.svelte';
	import NumberSetting from './NumberSetting.svelte';
	import { SCHOOLS } from './schools';

	const templates = SCHOOLS.map((s): [string, string] => [s.mode, `${s.label} (${s.name})`]);

	let settings = $derived($appStore.universitySettings);
	let isPreset = $derived(settings.mode !== 'custom');
	let selectedTemplate = $state('');

	const withNewIds = (tiers: HonorTier[]) =>
		tiers.map((tier) => ({ ...tier, id: crypto.randomUUID() }));

	function loadTemplate(mode: string) {
		selectedTemplate = mode;
		if (!(mode in UNIVERSITY_PRESETS)) return;

		const preset = UNIVERSITY_PRESETS[mode as keyof typeof UNIVERSITY_PRESETS];
		saveCustomSettings({
			...preset,
			deansListTiers: withNewIds(preset.deansListTiers),
			latinHonorsTiers: withNewIds(preset.latinHonorsTiers)
		});
	}
</script>

{#snippet presetButton(mode: UniversityMode, label: string)}
	<Button
		variant={settings.mode === mode ? 'default' : 'outline'}
		size="sm"
		onclick={() => appStore.selectUniversity(mode)}
		class="h-9 w-full justify-between px-3 text-xs"
	>
		<span>{label}</span>
		{#if settings.mode === mode}<Check size={14} />{/if}
	</Button>
{/snippet}

<div class="space-y-4 text-xs">
	<div class="grid items-start gap-4 lg:grid-cols-2">
		<!-- Preset Selector -->
		<div class="space-y-2.5">
			<Label class="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
				University Preset
			</Label>

			<div class="space-y-2">
				<div class="grid grid-cols-2 gap-2">
					{#each SCHOOLS as school (school.mode)}
						{@render presetButton(school.mode, school.label)}
					{/each}
				</div>
				{@render presetButton('custom', 'Custom')}
			</div>

			{#if isPreset}
				<div class="flex items-center gap-1.5 pt-0.5 text-[11px] text-muted-foreground">
					<Lock size={12} class="shrink-0" />
					<span>Presets are read-only. Select <strong>Custom</strong> to edit.</span>
				</div>
			{:else}
				<div class="space-y-1.5 border-t border-border/40 pt-2">
					<div class="flex items-center gap-1 text-[11px] text-muted-foreground">
						<Copy size={11} />
						<span>Start from a university template:</span>
					</div>

					<OptionSelect
						options={templates}
						value={selectedTemplate}
						placeholder="Select preset to populate Custom..."
						class="h-8 bg-background"
						onChange={loadTemplate}
					/>
				</div>
			{/if}
		</div>

		<!-- Grade Scale & Direction -->
		<div class="space-y-3 rounded-lg bg-muted/30 p-3.5">
			<p class="font-semibold text-foreground">Grading Scale & Direction</p>

			<div class="grid grid-cols-2 gap-x-2.5 gap-y-3">
				<NumberSetting setting="gradeMin" label="Min Grade" step="0.1" fallback={0} />
				<NumberSetting setting="gradeMax" label="Max Grade" step="0.1" fallback={4} />
				<NumberSetting
					setting="gradeStep"
					label="Grade Step"
					step="0.01"
					fallback={0.25}
					placeholder="e.g. 0.25"
				/>
				<NumberSetting
					setting="failingGrade"
					label="Failing Grade"
					step="0.1"
					fallback={null}
					placeholder="e.g. 0.0 or 5.0"
				/>
			</div>

			<div class="space-y-1">
				<Label class="text-[11px] text-muted-foreground">Direction</Label>
				<div class="flex h-9 items-center gap-1 rounded-md border border-input bg-muted/40 p-1">
					{#each ['ascending', 'descending'] as const as direction (direction)}
						<button
							type="button"
							disabled={isPreset}
							onclick={() => saveCustomSettings({ ...settings, gradeDirection: direction })}
							class="h-full flex-1 rounded-sm text-[11px] font-medium capitalize transition-all disabled:cursor-not-allowed disabled:opacity-50 {settings.gradeDirection ===
							direction
								? 'border border-border/40 bg-background font-semibold text-primary shadow-xs'
								: 'text-muted-foreground hover:text-foreground'}"
						>
							{direction}
						</button>
					{/each}
				</div>
			</div>
		</div>
	</div>

	<div class="grid items-start gap-4 lg:grid-cols-2">
		<HonorRules
			honor="deansList"
			icon={GraduationCap}
			title="Dean's List Rules"
			tiersTitle="Dean's List Cutoffs"
		>
			<div class="grid grid-cols-2 gap-2.5">
				<NumberSetting setting="deansListMinUnits" label="Min Term Units" fallback={0} />
				<NumberSetting
					setting="deansListMinCourseGrade"
					label="Min Course Grade"
					step="0.1"
					fallback={null}
					placeholder="None"
				/>
			</div>
		</HonorRules>

		<HonorRules
			honor="latinHonors"
			icon={Award}
			title="Latin Honors Rules"
			tiersTitle="Honors Tiers"
		>
			<div class="flex items-center justify-between pt-1">
				<div class="space-y-0.5">
					<Label class="text-[11px] font-medium text-foreground">Enforce No-Fail Policy</Label>
					<p class="text-[10px] leading-tight text-muted-foreground">
						Disqualify student if any course matches failing grade ({settings.failingGrade ??
							'N/A'}).
					</p>
				</div>
				<Switch
					disabled={isPreset}
					checked={settings.latinHonorsNoFailPolicy}
					onCheckedChange={(isEnforced) =>
						saveCustomSettings({ ...settings, latinHonorsNoFailPolicy: isEnforced })}
				/>
			</div>
		</HonorRules>
	</div>
</div>
