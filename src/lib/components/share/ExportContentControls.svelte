<script lang="ts">
	import type { ShareMessage, Term, ValueDisplay } from '$lib/schemas';
	import { getTrend, NOT_EARNED_MESSAGES, termsUpTo, type ShareData } from '$lib/logic/share';
	import { appStore } from '$lib/stores/appState';
	import { shareStore } from '$lib/stores/shareState';
	import { Label } from '$lib/components/ui/label';
	import { Switch } from '$lib/components/ui/switch';
	import OptionSelect from '$lib/components/ui/select/option-select.svelte';
	import SegmentedControl from './SegmentedControl.svelte';

	type ToggleOption =
		| 'showHonors'
		| 'showNotEarnedMessage'
		| 'showCourses'
		| 'showNonAcademic'
		| 'showTrend'
		| 'showCgpa';

	const valueDisplays: ValueDisplay[] = ['full', 'masked', 'hidden'];

	let {
		data,
		activeTerm,
		latestTerm,
		selectedTermId,
		courseModes = $bindable(),
		onSelectTerm
	}: {
		data: ShareData;
		activeTerm: Term | undefined;
		latestTerm: Term | undefined;
		selectedTermId: string;
		courseModes: Record<string, ValueDisplay>;
		onSelectTerm: (id: string) => void;
	} = $props();

	let config = $derived($shareStore);
	let options = $derived(config.layouts[config.layout]);
	let isTerm = $derived(config.subject === 'term');
	let terms = $derived($appStore.terms);

	let termNames = $derived(
		terms.map((t): [string, string] => [
			t.id,
			t.id === latestTerm?.id ? `${t.name} (Latest)` : t.name
		])
	);

	let adjustableCourses = $derived(
		(activeTerm?.courses ?? []).filter((c) => c.type === 'graded' || options.showNonAcademic)
	);

	let trendTerms = $derived(isTerm && activeTerm ? termsUpTo(terms, activeTerm) : terms);
	let canShowTrend = $derived(getTrend(trendTerms, $appStore.universitySettings).length > 0);

	function setAllGrades(mode: ValueDisplay) {
		courseModes = {};
		shareStore.setOptions({ gradeDisplay: mode });
	}
</script>

{#snippet switchRow(label: string, checked: boolean, onChange: (value: boolean) => void)}
	<div class="flex items-center justify-between gap-3">
		<span class="text-xs">{label}</span>
		<Switch {checked} onCheckedChange={onChange} aria-label={label} />
	</div>
{/snippet}

{#snippet toggle(label: string, option: ToggleOption)}
	{@render switchRow(label, options[option], (value) => shareStore.setOptions({ [option]: value }))}
{/snippet}

<div class="space-y-3">
	<SegmentedControl
		heading="Layout"
		options={['stat-stack', 'honors-headline', 'scorecard']}
		names={{ 'stat-stack': 'Stat stack', 'honors-headline': 'Honors' }}
		value={config.layout}
		onChange={(layout) => shareStore.setConfig({ layout })}
	/>
	<SegmentedControl
		heading="Share"
		label="What to share"
		options={['term', 'cumulative']}
		names={{ term: 'This term' }}
		value={config.subject}
		onChange={(subject) => shareStore.setConfig({ subject })}
	/>
	{#if isTerm && terms.length > 0}
		<OptionSelect label="Term" options={termNames} value={selectedTermId} onChange={onSelectTerm} />
	{/if}
</div>

<!-- What the current layout shows -->
<div class="space-y-3 border-t border-border/50 pt-4">
	<Label class="block font-semibold text-(--subtle)">Show on this layout</Label>

	<div>
		<span class="mb-1.5 block text-xs">{isTerm ? 'Term GPA' : 'Cumulative GPA'}</span>
		<SegmentedControl
			label="GPA display"
			options={valueDisplays}
			value={options.gpaDisplay}
			onChange={(gpaDisplay) => shareStore.setOptions({ gpaDisplay })}
		/>
	</div>

	{@render toggle(isTerm ? "Dean's List" : 'Latin Honors', 'showHonors')}

	{#if options.showHonors && !data.honorEarned}
		{@render toggle('Show a kind message instead', 'showNotEarnedMessage')}
		{#if options.showNotEarnedMessage}
			<OptionSelect
				label="Kind message"
				options={Object.entries(NOT_EARNED_MESSAGES)}
				value={options.notEarnedMessage}
				onChange={(value) => shareStore.setOptions({ notEarnedMessage: value as ShareMessage })}
			/>
		{/if}
	{/if}

	{#if isTerm}
		{@render toggle('CGPA', 'showCgpa')}
		{@render toggle('Courses', 'showCourses')}
	{/if}

	{#if isTerm && options.showCourses}
		{@render toggle('Non-academic courses', 'showNonAcademic')}

		<div>
			<span class="mb-1.5 block text-xs">Course grades</span>
			<SegmentedControl
				label="Course grade display"
				options={valueDisplays}
				value={options.gradeDisplay}
				onChange={setAllGrades}
			/>
		</div>

		{#if adjustableCourses.length > 0}
			<details class="group">
				<summary class="cursor-pointer text-xs text-(--subtle) hover:text-(--text)">
					Adjust each course
				</summary>
				<div class="mt-2 space-y-1.5">
					{#each adjustableCourses as course (course.id)}
						{@const name = course.name || 'Untitled Course'}
						<div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] items-center gap-2">
							<span class="truncate text-xs">{name}</span>
							<SegmentedControl
								label="{name} grade display"
								options={valueDisplays}
								value={courseModes[course.id] ?? options.gradeDisplay}
								onChange={(mode) => (courseModes[course.id] = mode)}
							/>
						</div>
					{/each}
				</div>
			</details>
		{/if}
	{/if}

	{#if canShowTrend}
		{@render toggle('Trend line', 'showTrend')}
	{:else}
		<div class="flex items-center justify-between gap-3">
			<span class="text-xs">Trend line</span>
			<span class="text-[11px] text-(--subtle)">Needs two graded terms</span>
		</div>
	{/if}
	{@render switchRow('Watermark', config.showWatermark, (showWatermark) =>
		shareStore.setConfig({ showWatermark })
	)}
</div>
