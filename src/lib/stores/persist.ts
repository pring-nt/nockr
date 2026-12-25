import { toast } from 'svelte-sonner';
import { writable } from 'svelte/store';

export const STORAGE_KEYS = {
	state: 'nockr_state',
	theme: 'nockr_theme',
	share: 'nockr_share'
} as const;

const TOAST_ID = 'storage-failed';
const failingKeys = new Set<string>();

/** The page keeps working after a failed write, so the failure has to be shown */
export function saveToStorage(key: string, value: unknown) {
	if (typeof localStorage === 'undefined') return;

	try {
		localStorage.setItem(key, JSON.stringify(value));
		if (failingKeys.delete(key) && failingKeys.size === 0) toast.dismiss(TOAST_ID);
	} catch (error) {
		console.error(`[Nockr] Failed to save ${key}:`, error);
		failingKeys.add(key);
		toast.error('Your changes are not being saved', {
			id: TOAST_ID,
			description:
				'Your browser storage is full or blocked. Download a backup from Settings before you leave this page.',
			duration: Number.POSITIVE_INFINITY
		});
	}
}

/** A store that saves every change to localStorage */
export function persistedStore<T>(key: string, initial: T) {
	const { subscribe, set: setUnsaved, update: updateUnsaved } = writable(initial);

	function set(value: T) {
		saveToStorage(key, value);
		setUnsaved(value);
	}

	function update(change: (current: T) => T) {
		updateUnsaved((current) => {
			const next = change(current);
			saveToStorage(key, next);
			return next;
		});
	}

	/** Takes on changes from other tabs without saving them again. `read` gives null to skip one. */
	function syncTabs(getDefault: () => T, read: (json: unknown) => T | null) {
		if (typeof window === 'undefined') return;

		window.addEventListener('storage', (e) => {
			if (e.key !== key) return;
			if (e.newValue === null) return setUnsaved(getDefault());

			try {
				const value = read(JSON.parse(e.newValue));
				if (value !== null) setUnsaved(value);
			} catch (error) {
				console.error(`[Nockr] Failed to read ${key} from another tab:`, error);
			}
		});
	}

	return { subscribe, set, update, syncTabs };
}
