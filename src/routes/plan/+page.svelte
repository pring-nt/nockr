<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { appStore } from '$lib/stores/appState';
	import { tween } from '$lib/motion';
	import ChecklistDrawer from '$lib/components/plan/ChecklistDrawer.svelte';
	import ChecklistPanel from '$lib/components/plan/ChecklistPanel.svelte';
	import PlanCanvas from '$lib/components/plan/PlanCanvas.svelte';
	import PlanDeck from '$lib/components/plan/PlanDeck.svelte';

	let panelOpen = $derived($appStore.ui?.checklistPanelOpen ?? true);
	const phone = new MediaQuery('max-width: 767px');
</script>

<svelte:head>
	<title>Flowchart Planner — Nockr</title>
</svelte:head>

{#if phone.current}
	<div class="flex h-[calc(100dvh-var(--header-height,56px))] flex-col overflow-hidden">
		<PlanDeck />
		<ChecklistDrawer />
	</div>
{:else}
	<div class="flex h-[calc(100vh-var(--header-height,56px))] overflow-hidden bg-transparent">
		<aside
			use:tween={{ styles: { width: panelOpen ? '260px' : '40px' } }}
			class="shrink-0 overflow-hidden border-r border-border/40"
			style="width: 260px"
		>
			<ChecklistPanel />
		</aside>

		<PlanCanvas />
	</div>
{/if}
