import type { Term, Course, CourseType, UniversitySettings } from '$lib/schemas';

export function gradedCourses(courses: Course[]): Course[] {
	return courses.filter((c) => c.type === 'graded' && c.grade !== null);
}

export function isPassingGrade(grade: number | null, settings?: UniversitySettings): boolean {
	if (grade === null) return false;
	if (!settings || settings.failingGrade === null) return grade > 0;

	return settings.gradeDirection === 'descending'
		? grade < settings.failingGrade
		: grade > settings.failingGrade;
}

/** Whether a course has a final outcome, rather than being planned or currently registered */
export function isCourseFinished(course: Course): boolean {
	if (course.type === 'graded') return course.grade !== null;
	return course.type === 'credited' || course.result !== 'pending';
}

export function isCoursePassed(course: Course, settings?: UniversitySettings): boolean {
	if (course.type === 'graded') return isPassingGrade(course.grade, settings);
	return course.type === 'credited' || course.result === 'passed';
}

/** Graded courses need at least 1 unit, so returning to 'graded' lifts a 0-unit course */
export function courseTypeChange(units: number, type: CourseType) {
	return { type, units: type === 'graded' ? Math.max(1, units) : units };
}

function sumBy<T>(items: T[], valueOf: (item: T) => number): number {
	return items.reduce((sum, item) => sum + valueOf(item), 0);
}

function sumUnits(courses: Course[]): number {
	return sumBy(courses, (c) => c.units);
}

export function computeTermAttemptedUnits(term: Term): number {
	return sumUnits(gradedCourses(term.courses));
}

export function computeAttemptedUnits(terms: Term[]): number {
	return sumBy(terms, computeTermAttemptedUnits);
}

function termQualityPoints(term: Term): number {
	return sumBy(gradedCourses(term.courses), (c) => (c.grade as number) * c.units);
}

export function computeCGPA(terms: Term[]): number | null {
	const units = computeAttemptedUnits(terms);
	return units === 0 ? null : sumBy(terms, termQualityPoints) / units;
}

export function computeTGPA(term: Term): number | null {
	return computeCGPA([term]);
}

/** All GPA-bearing units in a term, including courses that have no grade yet */
export function computeTermTotalUnits(term: Term): number {
	return sumUnits(term.courses.filter((c) => c.type === 'graded'));
}

export function computeTermUnitsEarned(term: Term, settings?: UniversitySettings): number {
	return sumUnits(gradedCourses(term.courses).filter((c) => isPassingGrade(c.grade, settings)));
}

export function computeUnitsEarned(terms: Term[], settings?: UniversitySettings): number {
	return sumBy(terms, (term) => computeTermUnitsEarned(term, settings));
}

/** Units from credited and passed non-academic courses, which sit outside the program total */
export function computeTermNonGpaUnits(term: Term): number {
	return sumUnits(term.courses.filter((c) => c.type !== 'graded' && isCoursePassed(c)));
}

export function computeNonGpaUnits(terms: Term[]): number {
	return sumBy(terms, computeTermNonGpaUnits);
}
