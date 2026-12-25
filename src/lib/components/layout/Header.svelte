<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { TooltipButton } from '$lib/components/ui/tooltip-button/index.js';
	import {
		SlidersHorizontal,
		Target,
		Share2,
		LayoutDashboard,
		Calendar,
		CircleQuestionMark,
		Info
	} from 'lucide-svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import IconMenu from '$lib/components/term/IconMenu.svelte';
	import GettingStartedModal from '$lib/components/layout/GettingStartedModal.svelte';
	import AboutModal from '$lib/components/layout/AboutModal.svelte';
	import { appStore } from '$lib/stores/appState';
	import { slottleHandoff } from '$lib/stores/slottleHandoff';
	import { cn } from '$lib/utils.js';

	let gettingStartedOpen = $state(false);
	let aboutOpen = $state(false);
	let isSettingsPage = $derived(page.url.pathname.startsWith('/settings'));

	const secondaryActions = [
		{
			label: 'Export Card',
			tooltip: 'Export academic summary',
			Icon: Share2,
			path: '/export' as const
		},
		{
			label: 'Getting Started',
			tooltip: 'Getting started',
			Icon: CircleQuestionMark,
			onclick: () => (gettingStartedOpen = true)
		},
		{
			label: 'About Nockr',
			tooltip: 'About Nockr',
			Icon: Info,
			onclick: () => (aboutOpen = true)
		}
	];
	const menuItemClass = 'flex cursor-pointer items-center gap-2.5 text-xs';

	$effect(() => {
		if ($appStore.ui.hasSeenOnboarding) return;
		// Someone arriving from Slottle came to import, so the guide would only be in the way
		gettingStartedOpen = $slottleHandoff === null;
		appStore.update((state) => ({ ...state, ui: { ...state.ui, hasSeenOnboarding: true } }));
	});
</script>

{#snippet navPill(path: '/' | '/plan', label: string, Icon: typeof Info, isCurrent: boolean)}
	<a
		href={resolve(path)}
		class={cn(
			'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors sm:px-2.5',
			isCurrent
				? 'bg-background text-foreground shadow-xs'
				: 'text-muted-foreground hover:text-foreground'
		)}
	>
		<Icon size={13} />
		<span class="hidden sm:inline">{label}</span>
	</a>
{/snippet}

{#snippet menuItemContent(label: string, Icon: typeof Info)}
	<Icon size={14} class="text-muted-foreground" />
	<span>{label}</span>
{/snippet}

<header
	class="relative z-30 flex h-14 w-full shrink-0 items-center justify-between border-b border-border/40 bg-background/50 px-3 sm:px-6"
>
	<!-- Brand & Navigation -->
	<div class="flex items-center gap-2.5 sm:gap-6">
		<a href={resolve('/')} class="flex items-center gap-2 no-underline">
			<div class="rounded-md border border-primary/20 bg-primary/10 p-1.5 text-primary">
				<Target size={18} />
			</div>
			<div class="flex items-center gap-1.5">
				<span class="gradient-text text-base font-semibold tracking-tight sm:text-lg">Nockr</span>
				<span
					class="hidden rounded-sm border border-border/40 bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-muted-foreground uppercase md:inline-flex"
				>
					{$appStore.universitySettings.mode}
				</span>
			</div>
		</a>

		<!-- Navigation Pills -->
		<nav class="flex items-center gap-0.5 rounded-lg border border-border/40 bg-muted/30 p-1">
			{@render navPill('/', 'Overview', LayoutDashboard, page.url.pathname === '/')}
			{@render navPill('/plan', 'Plan', Calendar, page.url.pathname.startsWith('/plan'))}
		</nav>
	</div>

	<!-- Quick Action Controls -->
	<div class="flex items-center gap-1 sm:gap-1.5">
		<!-- Desktop Secondary Actions -->
		<div class="hidden items-center gap-1 sm:flex">
			{#each secondaryActions as { label, tooltip, Icon, path, onclick } (label)}
				<TooltipButton
					{tooltip}
					side="bottom"
					href={path ? resolve(path) : undefined}
					{onclick}
					variant="ghost"
					size="icon"
					aria-label={label}
					class="h-8 w-8 text-muted-foreground transition-all duration-200 hover:bg-muted/50 hover:text-foreground"
				>
					<Icon size={16} />
				</TooltipButton>
			{/each}
		</div>

		<!-- Mobile Overflow Dropdown -->
		<div class="flex items-center gap-1 sm:hidden">
			<IconMenu
				label="More options"
				iconSize={16}
				triggerClass="h-8 w-8 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
				align="end"
				class="w-52"
			>
				{#each secondaryActions as { label, Icon, path, onclick } (label)}
					{#if path}
						<DropdownMenu.Item class={menuItemClass}>
							{#snippet child({ props })}
								<a {...props} href={resolve(path)}>{@render menuItemContent(label, Icon)}</a>
							{/snippet}
						</DropdownMenu.Item>
						<DropdownMenu.Separator />
					{:else}
						<DropdownMenu.Item {onclick} class={menuItemClass}>
							{@render menuItemContent(label, Icon)}
						</DropdownMenu.Item>
					{/if}
				{/each}
			</IconMenu>
		</div>

		<div class="mx-0.5 h-4 w-px bg-border/60 sm:mx-1"></div>

		<TooltipButton
			tooltip="Themes, university, and data"
			side="bottom"
			href={resolve('/settings')}
			variant="outline"
			size="sm"
			aria-label="Settings"
			aria-current={isSettingsPage ? 'page' : undefined}
			class={cn(
				'h-8 gap-1.5 border-border/60 px-2 text-xs transition-all duration-200 hover:bg-muted/50 focus-visible:ring-1 focus-visible:ring-ring sm:px-3',
				isSettingsPage ? 'bg-muted/60' : 'bg-background/50'
			)}
		>
			<SlidersHorizontal size={14} />
			<span class="hidden font-medium sm:inline">Settings</span>
		</TooltipButton>
	</div>
</header>

<GettingStartedModal bind:open={gettingStartedOpen} />
<AboutModal bind:open={aboutOpen} />
