import { moveCourse, removeTerm } from '$lib/logic/terms';
import { CourseSchema, type Course, type Term } from '$lib/schemas';
import { appStore } from '$lib/stores/appState';

export function updateTerms(change: (terms: Term[]) => Term[]) {
	appStore.update((state) => ({ ...state, terms: change(state.terms) }));
}

export function updateCourses(termId: string, change: (courses: Course[]) => Course[]) {
	updateTerms((terms) =>
		terms.map((term) => (term.id === termId ? { ...term, courses: change(term.courses) } : term))
	);
}

/** Adds an empty term at the end and returns its id */
export function addTerm(): string {
	const id = crypto.randomUUID();
	updateTerms((terms) => [...terms, { id, name: `Term ${terms.length + 1}`, courses: [] }]);
	return id;
}

export function renameTerm(id: string, name: string) {
	updateTerms((terms) => terms.map((term) => (term.id === id ? { ...term, name } : term)));
}

export function deleteTerm(id: string) {
	updateTerms((terms) => removeTerm(terms, id));
}

/** Adds an empty course at the end of a term and returns its id */
export function addCourse(termId: string): string {
	const id = crypto.randomUUID();
	updateCourses(termId, (courses) => [...courses, CourseSchema.parse({ id })]);
	return id;
}

export function updateCourse(termId: string, courseId: string, changes: Partial<Course>) {
	updateCourses(termId, (courses) =>
		courses.map((course) => (course.id === courseId ? { ...course, ...changes } : course))
	);
}

export function deleteCourse(termId: string, courseId: string) {
	updateCourses(termId, (courses) => courses.filter((course) => course.id !== courseId));
}

export function moveCourseTo(courseId: string, fromTermId: string, toTermId: string) {
	updateTerms((terms) => moveCourse(terms, courseId, fromTermId, toTermId));
}
