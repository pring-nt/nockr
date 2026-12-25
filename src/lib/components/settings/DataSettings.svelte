<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Download, FileSpreadsheet, Upload } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import ImportModal from '$lib/components/settings/ImportModal.svelte';
	import { appStore } from '$lib/stores/appState';
	import { shareStore } from '$lib/stores/shareState';
	import { themeStore } from '$lib/stores/themeState';
	import {
		MAX_BACKUP_BYTES,
		ShareConfigSchema,
		ThemeSettingsSchema,
		type AppState
	} from '$lib/schemas';
	import { download, readPickedFile } from '$lib/files';

	interface PendingBackup {
		state: AppState;
		clearedGrades: number;
		theme: unknown;
		share: unknown;
	}

	let importModalOpen = $state(false);
	let fileInputEl = $state<HTMLInputElement | null>(null);
	let pendingBackup = $state.raw<PendingBackup | null>(null);

	let pendingTerms = $derived(pendingBackup?.state.terms ?? []);
	let pendingCourses = $derived(pendingTerms.flatMap((term) => term.courses));

	function exportState() {
		const backup = { ...$appStore, theme: $themeStore, share: $shareStore };
		const day = new Date().toISOString().split('T')[0];
		download(
			'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2)),
			`nockr-backup-${day}.json`
		);
	}

	async function importState(event: Event) {
		const json = await readPickedFile(
			event,
			MAX_BACKUP_BYTES,
			'That file is too large to be a Nockr backup, so nothing was changed.'
		);
		if (json === null) return;

		try {
			const parsed = JSON.parse(json);
			const backup = appStore.readBackup(parsed);
			if (!backup) {
				toast.error('That file is not a Nockr backup, so nothing was changed.');
				return;
			}
			pendingBackup = { ...backup, theme: parsed.theme, share: parsed.share };
		} catch {
			toast.error('That file is not a valid JSON backup.');
		}
	}

	function restoreBackup() {
		if (!pendingBackup) return;
		const { state, clearedGrades, theme, share } = pendingBackup;
		pendingBackup = null;

		appStore.set(state);

		const themeResult = ThemeSettingsSchema.safeParse(theme);
		if (themeResult.success) themeStore.set(themeResult.data);

		const shareResult = ShareConfigSchema.safeParse(share);
		if (shareResult.success) shareStore.update(() => shareResult.data);

		if (clearedGrades > 0) {
			toast.warning(
				`Backup restored. ${clearedGrades} ${clearedGrades === 1 ? 'grade was' : 'grades were'} outside your grading scale and got cleared.`
			);
		} else {
			toast.success('Backup restored');
		}
	}

	const actions = [
		{
			label: 'Import Grades (ArchersHub)',
			icon: FileSpreadsheet,
			iconClass: 'text-primary',
			onclick: () => (importModalOpen = true)
		},
		{
			label: 'Backup (JSON)',
			icon: Download,
			iconClass: 'text-muted-foreground',
			onclick: exportState
		},
		{
			label: 'Restore (JSON)',
			icon: Upload,
			iconClass: 'text-muted-foreground',
			onclick: () => fileInputEl?.click()
		}
	];
</script>

<div class="space-y-3 text-xs">
	<p class="text-[11px] text-muted-foreground">
		Your data only lives in this browser, so keep a backup before clearing site data or switching
		devices.
	</p>

	<div class="grid gap-2 sm:grid-cols-3">
		{#each actions as { label, icon: Icon, iconClass, onclick } (label)}
			<Button
				variant="outline"
				size="sm"
				{onclick}
				class="h-9 justify-start gap-2 bg-background px-3 text-xs font-normal"
			>
				<Icon size={14} class={iconClass} />
				<span>{label}</span>
			</Button>
		{/each}
	</div>
</div>

<input bind:this={fileInputEl} type="file" accept=".json" class="hidden" onchange={importState} />

<ImportModal bind:open={importModalOpen} />

<Dialog.Root
	open={pendingBackup !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) pendingBackup = null;
	}}
>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Restore this backup?</Dialog.Title>
			<Dialog.Description class="text-xs">
				Found {pendingTerms.length}
				{pendingTerms.length === 1 ? 'term' : 'terms'} and {pendingCourses.length}
				{pendingCourses.length === 1 ? 'course' : 'courses'}. This replaces everything you have here
				now, and it can't be undone.
			</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (pendingBackup = null)}>Cancel</Button>
			<Button variant="destructive" onclick={restoreBackup}>Replace my data</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
