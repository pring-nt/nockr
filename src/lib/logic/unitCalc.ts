import {
	DEFAULT_PROGRAM_UNITS,
	MAX_PROGRAM_UNITS,
	type AppState,
	type UniversitySettings
} from '$lib/schemas';
import { isPassingGrade } from './gpa';

export function isValidProgramUnits(units: number | null | undefined): units is number {
	return Number.isInteger(units) && (units as number) > 0 && (units as number) <= MAX_PROGRAM_UNITS;
}

/** A total still on the default was never chosen, unless the user said to keep it */
export function isProgramUnitsSet(state: AppState): boolean {
	return state.ui.hasConfirmedUnits || state.totalProgramUnits !== DEFAULT_PROGRAM_UNITS;
}

export type GradeStepResult =
	| {
			status: 'ok';
			maxUnits: number;
			remainingAtBest: number;
			projectedCGPA: number;
			isDisqualified?: boolean;
	  }
	| { status: 'already'; projectedCGPA: number; isDisqualified?: boolean }
	| { status: 'impossible'; isDisqualified?: boolean }
	| { status: 'disqualified'; isDisqualified?: boolean }
	| { status: 'complete' };

const GRADE_TOLERANCE = 0.0001;

function isSameGrade(a: number, b: number): boolean {
	return Math.abs(a - b) < GRADE_TOLERANCE;
}

function round3(n: number): number {
	return Math.round(n * 1000) / 1000;
}

/**
 * Generates all valid grade steps from best grade to worst grade (inclusive).
 * Appends the failing grade as the final step if present.
 */
export function generateGradeSteps(settings: UniversitySettings): number[] {
	const { gradeMin, gradeMax, gradeStep = 0.5, gradeDirection, failingGrade } = settings;

	const decimals = String(gradeStep).split('.')[1]?.length ?? 2;
	const round = (n: number) => parseFloat(n.toFixed(decimals));

	const isAscending = gradeDirection === 'ascending';
	const [best, worst] = isAscending ? [gradeMax, gradeMin] : [gradeMin, gradeMax];
	const step = isAscending ? -gradeStep : gradeStep;
	const isInScale = (grade: number) =>
		isAscending ? grade >= worst - GRADE_TOLERANCE : grade <= worst + GRADE_TOLERANCE;

	const steps: number[] = [];
	for (let grade = round(best); isInScale(grade); grade = round(grade + step)) steps.push(grade);

	if (
		typeof failingGrade === 'number' &&
		!steps.some((grade) => isSameGrade(grade, failingGrade))
	) {
		steps.push(failingGrade);
	}

	return steps;
}

export function calcAtGrade(
	cgpa: number,
	unitsEarned: number,
	totalUnits: number,
	targetCGPA: number,
	targetGrade: number,
	settings: UniversitySettings,
	attemptedUnits: number = unitsEarned,
	hasFailingGrade: boolean = false,
	isHonorTarget: boolean = false
): GradeStepResult {
	const remaining = Math.max(0, totalUnits - unitsEarned);
	if (remaining <= 0) return { status: 'complete' };

	const isAscending = settings.gradeDirection === 'ascending';
	const bestGrade = isAscending ? settings.gradeMax : settings.gradeMin;

	const isTestingFailing =
		!isPassingGrade(targetGrade, settings) ||
		(settings.failingGrade !== null && isSameGrade(targetGrade, settings.failingGrade));

	// Latin Honors No-Fail Policy Disqualification Check (flagged without stopping math)
	const isDisqualified = Boolean(
		isHonorTarget && settings.latinHonorsNoFailPolicy && (hasFailingGrade || isTestingFailing)
	);

	const currentPoints = cgpa * attemptedUnits;
	const finalTotalAttempted = attemptedUnits + remaining;

	const meetsTarget = (projected: number) =>
		isAscending
			? projected >= targetCGPA - GRADE_TOLERANCE
			: projected <= targetCGPA + GRADE_TOLERANCE;

	// 1. Check if overall target CGPA is mathematically achievable even with top grades
	const bestCaseCGPA = (currentPoints + remaining * bestGrade) / finalTotalAttempted;
	if (!meetsTarget(bestCaseCGPA)) {
		return { status: 'impossible', isDisqualified };
	}

	// 2. Check if all remaining units at targetGrade satisfies the target
	const targetAllCGPA = (currentPoints + remaining * targetGrade) / finalTotalAttempted;
	if (meetsTarget(targetAllCGPA) || Math.abs(targetGrade - bestGrade) < 1e-8) {
		return { status: 'already', projectedCGPA: round3(targetAllCGPA), isDisqualified };
	}

	// 3. Solve for x units at targetGrade, (remaining - x) units at bestGrade
	const neededPoints = targetCGPA * finalTotalAttempted;
	const remainingPoints = neededPoints - currentPoints;
	const x = (remainingPoints - remaining * bestGrade) / (targetGrade - bestGrade);

	const maxUnits = Math.min(remaining, Math.max(0, Math.floor(x + 1e-8)));
	const remainingAtBest = remaining - maxUnits;
	const projectedCGPA = round3(
		(currentPoints + maxUnits * targetGrade + remainingAtBest * bestGrade) / finalTotalAttempted
	);

	return { status: 'ok', maxUnits, remainingAtBest, projectedCGPA, isDisqualified };
}
