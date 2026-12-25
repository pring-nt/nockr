import { toast } from 'svelte-sonner';

/** Reads the file picked in an input. Says why when it can't, and returns null */
export async function readPickedFile(
	event: Event,
	maxBytes: number,
	tooLargeMessage: string
): Promise<string | null> {
	const input = event.target as HTMLInputElement;
	const file = input.files?.[0];
	// Reset so the same file can be picked again
	input.value = '';
	if (!file) return null;

	if (file.size > maxBytes) {
		toast.error(tooLargeMessage);
		return null;
	}

	try {
		return await file.text();
	} catch {
		toast.error('That file could not be read.');
		return null;
	}
}

export function download(href: string, fileName: string) {
	const anchor = document.createElement('a');
	anchor.href = href;
	anchor.download = fileName;
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
}
