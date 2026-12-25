import { mergeChecklist, placeChecklistItem, type ChecklistSeed } from '$lib/logic/checklist';
import { ChecklistItemSchema, type ChecklistItem } from '$lib/schemas';
import { appStore } from '$lib/stores/appState';

export function updateChecklist(change: (items: ChecklistItem[]) => ChecklistItem[]) {
	appStore.update((state) => ({ ...state, courseChecklist: change(state.courseChecklist) }));
}

export function addItem(label: string) {
	const item = ChecklistItemSchema.parse({ id: crypto.randomUUID(), label });
	updateChecklist((items) => [...items, item]);
}

export function addSeeds(seeds: ChecklistSeed[]) {
	updateChecklist((items) => mergeChecklist(items, seeds));
}

export function updateItem(id: string, changes: Partial<ChecklistItem>) {
	updateChecklist((items) =>
		items.map((item) => (item.id === id ? { ...item, ...changes } : item))
	);
}

export function deleteItem(id: string) {
	updateChecklist((items) => items.filter((item) => item.id !== id));
}

/** Plans a checklist course into a term, at the end unless an index is given */
export function placeItem(item: ChecklistItem, termId: string, index?: number) {
	appStore.update((state) => ({
		...state,
		terms: placeChecklistItem(state.terms, item, termId, state.universitySettings, index)
	}));
}
