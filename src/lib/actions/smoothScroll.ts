import { isMotionReduced } from '$lib/motion';

const EASE_RATE = 14;
const MAX_FRAME_SECONDS = 0.1;
const SETTLED_PX = 0.5;
const END_SNAP_PX = 2;
const STALLED_RATIO = 0.5;
const MAX_STALLED_FRAMES = 3;
const LINE_HEIGHT_PX = 16;

export interface SmoothScrollController {
	scrollTo: (position: number) => void;
}

/** True when the pointer is over something inside the node that scrolls vertically itself */
function isOverVerticalScroller(start: EventTarget | null, node: HTMLElement): boolean {
	let element = start as HTMLElement | null;
	while (element && element !== node) {
		const isOverflowing = element.scrollHeight > element.clientHeight;
		if (isOverflowing && /^(auto|scroll)$/.test(getComputedStyle(element).overflowY)) return true;
		element = element.parentElement;
	}
	return false;
}

function wheelPixels(e: WheelEvent, pageWidth: number): number {
	if (e.deltaMode === WheelEvent.DOM_DELTA_LINE) return e.deltaY * LINE_HEIGHT_PX;
	if (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) return e.deltaY * pageWidth;
	return e.deltaY;
}

export function smoothScroll(
	node: HTMLElement,
	onReady?: (controller: SmoothScrollController) => void
) {
	let targetScrollLeft = node.scrollLeft;
	let animationFrameId: number | null = null;
	let lastTime: number | null = null;
	let stalledFrames = 0;

	function getMaxScroll(): number {
		return Math.max(0, node.scrollWidth - node.clientWidth);
	}

	function clampScroll(position: number): number {
		return Math.max(0, Math.min(getMaxScroll(), position));
	}

	function handleNativeScroll() {
		if (animationFrameId === null) targetScrollLeft = clampScroll(node.scrollLeft);
	}

	function startScroll() {
		animationFrameId ??= requestAnimationFrame(stepScroll);
	}

	function stopScroll() {
		targetScrollLeft = node.scrollLeft;
		animationFrameId = null;
		lastTime = null;
		stalledFrames = 0;
	}

	function stepScroll(timestamp: number) {
		if (lastTime === null) lastTime = timestamp;
		const elapsedSeconds = Math.min((timestamp - lastTime) / 1000, MAX_FRAME_SECONDS);
		lastTime = timestamp;

		const current = node.scrollLeft;
		const maxScroll = getMaxScroll();
		const boundedTarget = clampScroll(targetScrollLeft);
		const remaining = boundedTarget - current;

		if (Math.abs(remaining) < SETTLED_PX) {
			const isAtEnd = maxScroll > 0 && targetScrollLeft >= maxScroll - END_SNAP_PX;
			node.scrollLeft = isAtEnd ? node.scrollWidth : boundedTarget;
			stopScroll();
			return;
		}

		const intendedDelta = remaining * (1 - Math.exp(-EASE_RATE * elapsedSeconds));
		node.scrollLeft = current + intendedDelta;
		const actualDelta = node.scrollLeft - current;

		const isStalled = Math.abs(actualDelta) < Math.abs(intendedDelta) * STALLED_RATIO;
		stalledFrames = isStalled ? stalledFrames + 1 : 0;
		if (stalledFrames >= MAX_STALLED_FRAMES) {
			stopScroll();
			return;
		}

		animationFrameId = requestAnimationFrame(stepScroll);
	}

	function handleWheelScroll(e: WheelEvent) {
		if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
		if (e.deltaY === 0 || isOverVerticalScroller(e.target, node)) return;

		e.preventDefault();

		const origin = animationFrameId === null ? clampScroll(node.scrollLeft) : targetScrollLeft;
		targetScrollLeft = clampScroll(origin + wheelPixels(e, node.clientWidth));

		// Easing repaints the whole area every frame, which software rendering can't keep up with
		if (isMotionReduced()) node.scrollLeft = targetScrollLeft;
		else startScroll();
	}

	function scrollTo(position: number) {
		targetScrollLeft = position;

		if (isMotionReduced()) node.scrollLeft = Math.min(position, node.scrollWidth);
		else startScroll();
	}

	node.addEventListener('wheel', handleWheelScroll, { passive: false });
	node.addEventListener('scroll', handleNativeScroll, { passive: true });

	onReady?.({ scrollTo });

	return {
		destroy() {
			node.removeEventListener('wheel', handleWheelScroll);
			node.removeEventListener('scroll', handleNativeScroll);
			if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
		}
	};
}
