/** Focuses an input as it appears, optionally selecting its text */
export function focusOnMount(node: HTMLInputElement, options?: { select: boolean }) {
	node.focus();
	if (options?.select) node.select();
}
