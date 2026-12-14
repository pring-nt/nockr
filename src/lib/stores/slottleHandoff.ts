import { writable } from 'svelte/store';

const HASH_PREFIX = '#slottle=';

/** The file Slottle sent in the link, waiting for the student to confirm it */
export const slottleHandoff = writable<string | null>(null);

function decode(encoded: string): string {
	try {
		const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'));
		return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
	} catch {
		// A cut off link still reaches the importer, which says it could not be read
		return '{';
	}
}

/** Takes the grades out of the address bar as soon as they are read */
export function takeSlottleHandoff() {
	const { hash, pathname, search } = window.location;
	if (!hash.startsWith(HASH_PREFIX)) return;

	window.history.replaceState(window.history.state, '', pathname + search);
	slottleHandoff.set(decode(hash.slice(HASH_PREFIX.length)));
}
