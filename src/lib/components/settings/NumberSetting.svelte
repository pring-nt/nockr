<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { getSettingsProblem } from '$lib/logic/validation';
	import { appStore } from '$lib/stores/appState';
	import { saveCustomSettings } from './customSettings';

	type NumberKey =
		| 'gradeMin'
		| 'gradeMax'
		| 'gradeStep'
		| 'failingGrade'
		| 'deansListMinUnits'
		| 'deansListMinCourseGrade';

	interface Props {
		setting: NumberKey;
		label: string;
		/** Saved when the field is left empty */
		fallback: number | null;
		step?: string;
		placeholder?: string;
	}

	let { setting, label, fallback, step, placeholder }: Props = $props();

	let settings = $derived($appStore.universitySettings);

	function commit(input: HTMLInputElement) {
		const parsed = parseFloat(input.value);
		const value = Number.isFinite(parsed) ? parsed : fallback;
		const next = { ...settings, [setting]: value };

		const problem = getSettingsProblem(next);
		if (problem) {
			toast.error(problem);
			input.value = String(settings[setting] ?? '');
			return;
		}
		input.value = String(value ?? '');
		if (value !== settings[setting]) saveCustomSettings(next);
	}
</script>

<div class="space-y-1">
	<Label class="text-[11px] text-muted-foreground">{label}</Label>
	<Input
		type="number"
		{step}
		{placeholder}
		disabled={settings.mode !== 'custom'}
		value={settings[setting] ?? ''}
		onblur={(e) => commit(e.currentTarget)}
		class="h-8 bg-background font-mono text-xs"
	/>
</div>
