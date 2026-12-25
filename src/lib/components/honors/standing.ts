import { computeAttemptedUnits, computeCGPA, computeUnitsEarned } from '$lib/logic/gpa';
import type { AppState } from '$lib/schemas';

export interface Standing {
	cgpa: number | null;
	attemptedUnits: number;
	unitsEarned: number;
	remainingUnits: number;
	/** The top of the grading scale, which is its lowest number when the scale is descending */
	bestGrade: number;
}

export function computeStanding(state: AppState): Standing {
	const { terms, universitySettings: settings, totalProgramUnits } = state;
	const unitsEarned = computeUnitsEarned(terms, settings);

	return {
		cgpa: computeCGPA(terms),
		attemptedUnits: computeAttemptedUnits(terms),
		unitsEarned,
		remainingUnits: Math.max(0, totalProgramUnits - unitsEarned),
		bestGrade: settings.gradeDirection === 'ascending' ? settings.gradeMax : settings.gradeMin
	};
}

/** The CGPA after getting the best grade in every remaining unit */
export function projectBestCGPA(cgpa: number, standing: Standing): number | null {
	const { attemptedUnits, remainingUnits, bestGrade } = standing;
	const totalUnits = attemptedUnits + remainingUnits;
	if (totalUnits <= 0) return null;
	return (cgpa * attemptedUnits + remainingUnits * bestGrade) / totalUnits;
}
