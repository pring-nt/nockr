import type {
	Course,
	HonorTier,
	ShareLayoutOptions,
	ShareMessage,
	ShareSubject,
	Term,
	UniversitySettings,
	ValueDisplay
} from '$lib/schemas';
import { computeCGPA, computeTGPA, computeUnitsEarned } from './gpa';
import { getDeansListTier, getLatinHonorsTier, isNoFailDisqualified } from './honors';

export interface ShareRow {
	id: string;
	label: string;
	value: string | null;
	isMuted?: boolean;
}

export interface ShareData {
	heading: string;
	gpaLabel: string;
	gpa: string | null;
	honor: string | null;
	honorEarned: boolean;
	courses: ShareRow[];
	stats: ShareRow[];
	/** One row on a term's card when asked for, otherwise empty */
	cgpa: ShareRow[];
	trend: number[];
}

// Kaomoji with combining accents fall apart in the sticker's mono font
export const NOT_EARNED_MESSAGES: Record<ShareMessage, string> = {
	'another-term': 'Another term down (・‿・)',
	'still-climbing': 'Still climbing o(≧▽≦)o',
	'one-step': 'One step closer (ﾉ◕ヮ◕)ﾉ',
	progress: 'Progress is progress (＾▽＾)',
	onward: 'Onward and upward ヽ(・∀・)ﾉ'
};

export function formatGpa(gpa: number | null, mode: ValueDisplay): string | null {
	if (gpa === null || mode === 'hidden') return null;
	return mode === 'masked' ? `${Math.floor(gpa)}.XXX` : gpa.toFixed(3);
}

export function formatCourseGrade(course: Course, mode: ValueDisplay): string | null {
	if (mode === 'hidden') return null;
	if (course.type === 'credited') return 'CR';
	if (course.type === 'non-academic') {
		if (course.result === 'pending') return null;
		return course.result === 'passed' ? 'P' : 'F';
	}
	if (course.grade === null) return null;
	return mode === 'masked' ? `${Math.floor(course.grade)}.XX` : course.grade.toFixed(2);
}

/** TGPA per term scaled to 0-1, where 1 is always the best term regardless of gradeDirection */
export function getTrend(terms: Term[], settings: UniversitySettings): number[] {
	const values = terms.map(computeTGPA).filter((tgpa) => tgpa !== null);
	if (values.length < 2) return [];

	const min = Math.min(...values);
	const span = Math.max(...values) - min;
	if (span === 0) return values.map(() => 0.5);

	return values.map((value) => {
		const scaled = (value - min) / span;
		return settings.gradeDirection === 'ascending' ? scaled : 1 - scaled;
	});
}

/** Everything up to and including a term, which is what its trend line covers */
export function termsUpTo(terms: Term[], term: Term): Term[] {
	return terms.slice(0, terms.findIndex((t) => t.id === term.id) + 1);
}

function resolveHonor(tier: HonorTier | null, options: ShareLayoutOptions): string | null {
	if (!options.showHonors) return null;
	if (tier) return tier.label;
	return options.showNotEarnedMessage ? NOT_EARNED_MESSAGES[options.notEarnedMessage] : null;
}

interface ShareRequest {
	terms: Term[];
	term: Term | undefined;
	subject: ShareSubject;
	settings: UniversitySettings;
	options: ShareLayoutOptions;
	courseModes: Record<string, ValueDisplay>;
}

export function buildShareData(request: ShareRequest): ShareData {
	const { terms, term, subject, settings, options, courseModes } = request;
	const cgpa = computeCGPA(terms);

	const summarize = (gpa: number | null, tier: HonorTier | null, trendTerms: Term[]) => ({
		gpa: formatGpa(gpa, options.gpaDisplay),
		honor: resolveHonor(tier, options),
		honorEarned: tier !== null,
		trend: options.showTrend ? getTrend(trendTerms, settings) : []
	});

	if (subject === 'cumulative' || !term) {
		const tier = isNoFailDisqualified(terms, settings) ? null : getLatinHonorsTier(cgpa, settings);
		const unitsEarned = computeUnitsEarned(terms, settings);
		return {
			...summarize(cgpa, tier, terms),
			heading: 'Cumulative',
			gpaLabel: 'CGPA',
			courses: [],
			stats: [
				{ id: 'units', label: 'Units earned', value: String(unitsEarned) },
				{ id: 'terms', label: 'Terms', value: String(terms.length) }
			],
			cgpa: []
		};
	}

	const tgpa = computeTGPA(term);
	const courses = options.showCourses
		? term.courses.filter((course) => course.type === 'graded' || options.showNonAcademic)
		: [];
	// Hiding the TGPA shouldn't also blank a CGPA that was asked for
	const cgpaDisplay = options.gpaDisplay === 'masked' ? 'masked' : 'full';

	return {
		...summarize(tgpa, getDeansListTier(term, tgpa, settings), termsUpTo(terms, term)),
		heading: term.name,
		gpaLabel: 'TGPA',
		courses: courses.map((course) => ({
			id: course.id,
			label: course.name || 'Untitled Course',
			value: formatCourseGrade(course, courseModes[course.id] ?? options.gradeDisplay),
			isMuted: course.type !== 'graded'
		})),
		stats: [],
		cgpa: options.showCgpa
			? [{ id: 'cgpa', label: 'CGPA', value: formatGpa(cgpa, cgpaDisplay) }]
			: []
	};
}
