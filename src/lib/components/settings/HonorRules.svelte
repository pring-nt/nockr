<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Plus, Trash2, type Award } from 'lucide-svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { MAX_LABEL, type HonorTier } from '$lib/schemas';
	import { appStore } from '$lib/stores/appState';
	import { saveCustomSettings } from './customSettings';

	interface Props {
		honor: 'deansList' | 'latinHonors';
		icon: typeof Award;
		title: string;
		tiersTitle: string;
		/** Rules only this honor has */
		children: Snippet;
	}

	let { honor, icon: Icon, title, tiersTitle, children }: Props = $props();

	let settings = $derived($appStore.universitySettings);
	let isPreset = $derived(settings.mode !== 'custom');
	let enabledKey = $derived(`${honor}Enabled` as const);
	let labelKey = $derived(`${honor}Label` as const);
	let tiersKey = $derived(`${honor}Tiers` as const);

	function saveTiers(tiers: HonorTier[]) {
		saveCustomSettings({ ...settings, [tiersKey]: tiers });
	}

	function addTier() {
		const { gradeMin: lowerBound, gradeMax: upperBound } = settings;
		const tier = { id: crypto.randomUUID(), label: 'New Tier', lowerBound, upperBound };
		saveTiers([...settings[tiersKey], tier]);
	}

	function updateTier(id: string, changes: Partial<HonorTier>) {
		saveTiers(settings[tiersKey].map((tier) => (tier.id === id ? { ...tier, ...changes } : tier)));
	}
</script>

{#snippet boundInput(tier: HonorTier, bound: 'lowerBound' | 'upperBound')}
	<Input
		type="number"
		step="0.01"
		disabled={isPreset}
		value={tier[bound]}
		onblur={(e) => {
			const parsed = parseFloat(e.currentTarget.value);
			const next = Number.isFinite(parsed) ? parsed : tier[bound];
			e.currentTarget.value = String(next);
			if (next !== tier[bound]) updateTier(tier.id, { [bound]: next });
		}}
		class="h-7 w-14 bg-background px-1 text-center font-mono text-xs"
	/>
{/snippet}

<div class="space-y-3 rounded-lg bg-muted/30 p-3.5">
	<div class="flex items-center justify-between">
		<div class="flex items-center gap-1.5 font-semibold text-foreground">
			<Icon size={15} class="text-primary" />
			<span>{title}</span>
		</div>
		<Switch
			disabled={isPreset}
			checked={settings[enabledKey]}
			onCheckedChange={(isEnabled) => saveCustomSettings({ ...settings, [enabledKey]: isEnabled })}
		/>
	</div>

	{#if settings[enabledKey]}
		<div class="space-y-3 border-t border-border/30 pt-2">
			<div class="space-y-1">
				<Label class="text-[11px] text-muted-foreground">Label</Label>
				<Input
					type="text"
					disabled={isPreset}
					value={settings[labelKey]}
					maxlength={MAX_LABEL}
					oninput={(e) => saveCustomSettings({ ...settings, [labelKey]: e.currentTarget.value })}
					class="h-8 bg-background text-xs"
				/>
			</div>

			{@render children()}

			<div class="space-y-2 pt-1">
				<div class="flex items-center justify-between">
					<Label class="text-[11px] font-medium text-muted-foreground">{tiersTitle}</Label>
					<Button
						variant="ghost"
						size="sm"
						disabled={isPreset}
						onclick={addTier}
						class="h-6 gap-1 px-1.5 text-[11px] text-primary hover:bg-primary/10"
					>
						<Plus size={11} />
						<span>Add Tier</span>
					</Button>
				</div>

				{#each settings[tiersKey] as tier (tier.id)}
					<div class="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">
						<Input
							type="text"
							disabled={isPreset}
							value={tier.label}
							maxlength={MAX_LABEL}
							oninput={(e) => updateTier(tier.id, { label: e.currentTarget.value })}
							class="h-7 w-full bg-background text-xs sm:w-auto sm:flex-1"
						/>
						{@render boundInput(tier, 'lowerBound')}
						<span class="text-[10px] text-muted-foreground">-</span>
						{@render boundInput(tier, 'upperBound')}
						<Button
							variant="ghost"
							size="icon"
							disabled={isPreset}
							aria-label="Remove {tier.label || 'tier'}"
							onclick={() => saveTiers(settings[tiersKey].filter(({ id }) => id !== tier.id))}
							class="h-7 w-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
						>
							<Trash2 size={12} />
						</Button>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
