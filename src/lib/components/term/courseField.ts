import type { Course } from '$lib/schemas';

/** What every input for a course needs. Input ids are `idPrefix` plus the field's name. */
export interface CourseFieldProps {
	course: Course;
	termId: string;
	idPrefix: string;
	onNavigate: () => void;
}

export function focusElement(id: string) {
	document.getElementById(id)?.focus();
}
