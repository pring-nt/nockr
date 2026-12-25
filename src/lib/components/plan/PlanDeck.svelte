<script lang="ts">
	import { animate, cubicBezier } from 'animejs';
	import type { Term } from '$lib/schemas';
	import { appStore } from '$lib/stores/appState';
	import { isMotionReduced } from '$lib/motion';
	import { swipeDeck } from '$lib/actions/swipeDeck';
	import TermColumn from '$lib/components/plan/TermColumn.svelte';
	import { addTerm } from '$lib/components/term/termEdits';
	import TermReorderButton from '$lib/components/term/TermReorderButton.svelte';
	import { Button } from '$lib/components/ui/button';
	import { ArrowLeftRight, ChevronLeft, ChevronRight, Plus } from 'lucide-svelte';
	import { cn } from '$lib/utils.js';

	const SETTLE_MS = 220;
	const POP_MS = 320;
	const POP_EASE = cubicBezier(0.34, 1.56, 0.64, 1);
	const COMMIT_RATIO = 0.28;
	const COMMIT_VELOCITY = 0.5;
	const MAX_TILT_DEG = 10;
	const REVEAL_SCALE = 0.92;
	// Past the first or last card, a swipe only follows the finger this much
	const END_RESISTANCE = 0.3;
	const FLING_DISTANCE_RATIO = 1.4;

	let terms = $derived($appStore.terms);

	let activeId = $state<string | null>(null);
	let dx = $state(0);
	let revealDirection = $state<-1 | 0 | 1>(0);
	let isSettling = $state(false);
	let revealScale = $state(REVEAL_SCALE);
	let width = $state(0);

	let activeIndex = $derived(
		Math.max(
			0,
			terms.findIndex((term) => term.id === activeId)
		)
	);
	let revealIndex = $derived(revealDirection === 0 ? -1 : activeIndex + revealDirection);
	let previousTerm = $derived(terms[activeIndex - 1]);
	let nextTerm = $derived(terms[activeIndex + 1]);
	let tilt = $derived(width > 0 ? (dx / width) * MAX_TILT_DEG : 0);

	function cardTransform(index: number): string {
		if (index === activeIndex) return `translateX(${dx}px) rotate(${tilt}deg)`;
		if (index === revealIndex) return `scale(${revealScale})`;
		return `translateX(${index < activeIndex ? -130 : 130}%)`;
	}

	function handleMove(next: number) {
		if (isSettling) return;
		const isAtEnd =
			(next > 0 && activeIndex === 0) || (next < 0 && activeIndex === terms.length - 1);
		revealDirection = next < 0 ? 1 : -1;
		dx = isAtEnd ? next * END_RESISTANCE : next;
	}

	function reset() {
		dx = 0;
		revealDirection = 0;
		revealScale = REVEAL_SCALE;
		isSettling = false;
	}

	function settle(to: number, onCommit?: () => void) {
		if (isMotionReduced()) {
			onCommit?.();
			reset();
			return;
		}

		isSettling = true;
		const pose = { dx, scale: REVEAL_SCALE };

		animate(pose, {
			dx: { to, duration: SETTLE_MS, ease: 'outCubic' },
			scale: { to: onCommit ? 1 : REVEAL_SCALE, duration: POP_MS, ease: POP_EASE },
			onUpdate: () => {
				dx = pose.dx;
				revealScale = pose.scale;
			},
			onComplete: () => {
				onCommit?.();
				reset();
			}
		});
	}

	function fling(direction: -1 | 1) {
		const target = terms[activeIndex + direction];
		if (!target || isSettling) return;
		revealDirection = direction;
		settle(-direction * width * FLING_DISTANCE_RATIO, () => (activeId = target.id));
	}

	function handleRelease(distance: number, velocity: number) {
		if (isSettling) return;
		const isCommitted =
			Math.abs(distance) > width * COMMIT_RATIO || Math.abs(velocity) > COMMIT_VELOCITY;
		const direction = distance < 0 ? 1 : -1;

		if (isCommitted && terms[activeIndex + direction]) fling(direction);
		else settle(0);
	}

	// A held course needs its target under the finger right away, so this flip does not animate
	function handleEdgeHold(edge: -1 | 1) {
		const target = terms[activeIndex - edge];
		if (target) activeId = target.id;
	}

	function addAndShowTerm() {
		activeId = addTerm();
	}
</script>

{#snippet turnButton(direction: -1 | 1, label: string, target: Term | undefined)}
	<Button
		variant="ghost"
		size="sm"
		class={cn(
			'h-9 min-w-0 flex-1 gap-1 px-1.5 text-xs',
			direction > 0 ? 'justify-start' : 'justify-end'
		)}
		aria-label={target ? `${label}, ${target.name}` : label}
		disabled={!target}
		onclick={() => fling(direction)}
	>
		{#if direction > 0}<ChevronLeft size={18} class="shrink-0" />{/if}
		{#if target}<span class="truncate">{target.name}</span>{/if}
		{#if direction < 0}<ChevronRight size={18} class="shrink-0" />{/if}
	</Button>
{/snippet}

<div class="flex min-h-0 flex-1 flex-col">
	<div class="flex h-11 shrink-0 items-center gap-1 px-3">
		<!-- Each term sits on the side a swipe toward it would go, so the left arrow moves forward -->
		{@render turnButton(1, 'Next term', nextTerm)}

		<p class="shrink-0 text-center text-xs text-muted-foreground">
			{#if terms.length > 0}
				{activeIndex + 1} of {terms.length}
			{:else}
				No terms yet
			{/if}
		</p>

		{@render turnButton(-1, 'Previous term', previousTerm)}

		<TermReorderButton
			variant="ghost"
			size="icon"
			class="h-9 w-9 shrink-0 text-muted-foreground"
			aria-label="Reorder terms"
		>
			<ArrowLeftRight size={16} />
		</TermReorderButton>

		<Button
			variant="ghost"
			size="icon"
			class="h-9 w-9 shrink-0 text-muted-foreground"
			aria-label="Add term"
			onclick={addAndShowTerm}
		>
			<Plus size={18} />
		</Button>
	</div>

	<div
		bind:clientWidth={width}
		use:swipeDeck={{ onMove: handleMove, onRelease: handleRelease, onEdgeHold: handleEdgeHold }}
		class="relative isolate min-h-0 flex-1 touch-pan-y overflow-hidden"
	>
		<!-- Every term stays mounted so a held course can land on a neighbour and a swipe can reveal
		     the real next card; the rest wait off screen -->
		{#each terms as term, index (term.id)}
			<div
				inert={index !== activeIndex}
				class="absolute inset-x-3 top-1 bottom-3"
				style:z-index={index === activeIndex ? 10 : 0}
				style:transform={cardTransform(index)}
			>
				<TermColumn {term} deck />
			</div>
		{/each}

		{#if terms.length === 0}
			<div class="flex h-full items-center justify-center">
				<Button variant="outline" class="gap-2 border-dashed" onclick={addAndShowTerm}>
					<Plus size={16} /> Add Term
				</Button>
			</div>
		{/if}
	</div>
</div>
