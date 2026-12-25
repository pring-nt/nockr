import type { Term, HonorTier, UniversitySettings } from '$lib/schemas';
import { computeTermAttemptedUnits, gradedCourses } from './gpa';

/** Find the matching honor tier for a given GPA, or null if none match */
export function matchTier(gpa: number, tiers: HonorTier[]): HonorTier | null {
	const roundedGpa = Math.round(gpa * 1000) / 1000;
	return tiers.find((t) => roundedGpa >= t.lowerBound && roundedGpa <= t.upperBound) ?? null;
}

/** Check if student is disqualified from Latin Honors via no-fail policy */
export function isNoFailDisqualified(terms: Term[], settings: UniversitySettings): boolean {
	if (!settings.latinHonorsNoFailPolicy) return false;

	// An unset failing grade is null, which no graded course has
	return terms.some((term) =>
		gradedCourses(term.courses).some((c) => c.grade === settings.failingGrade)
	);
}

function hasDisqualifyingGrade(term: Term, settings: UniversitySettings): boolean {
	const threshold = settings.deansListMinCourseGrade;
	if (threshold === null) return false;

	return gradedCourses(term.courses).some((c) => {
		const grade = c.grade as number;
		return settings.gradeDirection === 'ascending' ? grade < threshold : grade > threshold;
	});
}

/** Agnostic Dean's List check for a single term */
export function getDeansListTier(
	term: Term,
	tgpa: number | null,
	settings: UniversitySettings
): HonorTier | null {
	if (!settings.deansListEnabled || tgpa === null) return null;
	if (computeTermAttemptedUnits(term) < settings.deansListMinUnits) return null;
	if (hasDisqualifyingGrade(term, settings)) return null;
	return matchTier(tgpa, settings.deansListTiers);
}

/** Latin Honors tier for current CGPA */
export function getLatinHonorsTier(
	cgpa: number | null,
	settings: UniversitySettings
): HonorTier | null {
	if (!settings.latinHonorsEnabled || cgpa === null) return null;
	return matchTier(cgpa, settings.latinHonorsTiers);
}
