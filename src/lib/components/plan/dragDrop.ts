import { SHADOW_ITEM_MARKER_PROPERTY_NAME } from 'svelte-dnd-action';

/** Options shared by every drop zone. Zones draw their own placeholder and hover styles. */
export const ZONE_DEFAULTS = { flipDurationMs: 0, morphDisabled: true, dropTargetStyle: {} };

/** True for the stand-in that marks where a dragged item would land */
export function isShadowItem(item: object): boolean {
	return Boolean((item as Record<string, unknown>)[SHADOW_ITEM_MARKER_PROPERTY_NAME]);
}

/** Sorts items into the order a drop left them in */
export function matchOrder<T extends { id: string }>(items: T[], dropped: { id: string }[]): T[] {
	const order = new Map(dropped.map((item, i) => [item.id, i]));
	return [...items].sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
}
