import { z } from 'zod';
import {
	MAX_COURSE_UNITS,
	MAX_IMPORT_BYTES,
	TermSchema,
	type Course,
	type CourseResult,
	type CourseType,
	type Term
} from '$lib/schemas';
import type { ChecklistSeed } from './checklist';

export type ImportResult =
	| {
			status: 'ok';
			source: 'archershub' | 'slottle';
			terms: Term[];
			checklist: ChecklistSeed[];
			skipped: number;
	  }
	| { status: 'empty'; message: string }
	| { status: 'error'; message: string };

interface RawRow {
	term: string;
	courseCode: string;
	credits: number;
	grade: number | null;
	status: string;
	type: CourseType;
	result: CourseResult;
	enrolled: boolean;
}

const PLANNED_STATUS = 'yet to register';
const MAX_ARCHERSHUB_GRADE = 4;
const INCLUDE_STATUSES = ['passed', 'failed', 'registered', 'credited', PLANNED_STATUS];

const STATUS_RESULTS: Record<string, CourseResult> = {
	passed: 'passed',
	failed: 'failed',
	credited: 'passed',
	registered: 'pending'
};

/** The file Slottle writes from the same ArchersHub data, without the HTML table */
const SlottleExportSchema = z.object({
	format: z.literal('slottle-nockr'),
	version: z.literal(1),
	rows: z.array(
		z.object({
			term: z.string(),
			code: z.string(),
			units: z.number(),
			grade: z.string(),
			status: z.enum(['passed', 'failed', 'credited', 'registered', PLANNED_STATUS]),
			gradeHidden: z.boolean().optional(),
			session: z.string().optional(),
			uncounted: z.boolean().optional()
		})
	)
});

function parseGrade(raw: string): number | null {
	const cleaned = raw.trim().replace(/^'+/, '').replace(/'+$/, '');
	if (!cleaned || cleaned === '-') return null;
	const num = parseFloat(cleaned);
	return isNaN(num) ? null : num;
}

/** Orders "Trimester 2" before "Trimester 10", and "AY 2024-2025 Term 3" before the year after */
function compareTerms(a: string, b: string): number {
	const numbers = (name: string) => name.match(/\d+/g)?.map(Number) ?? [999];
	const [left, right] = [numbers(a), numbers(b)];
	const index = left.findIndex((value, i) => value !== right[i]);

	return index === -1 ? left.length - right.length : left[index] - (right[index] ?? 0);
}

function classifyCourse(
	courseCode: string,
	credits: number,
	grade: number | null,
	status: string,
	isGradePending: boolean
): CourseType {
	if (status === 'credited') return 'credited';

	// 0-credit courses (SAS, LASARE, NSTP orientations) and pass/fail courses with no
	// numeric grade (PASSED, E) carry no GPA weight. LCLS (Lasallian Studies 1/2/3) and
	// NSTP have credits but are not counted toward GPA per DLSU policy
	if (
		credits === 0 ||
		courseCode.startsWith('LCLS') ||
		courseCode === 'LCLCSTOW' ||
		courseCode.startsWith('NSTP')
	) {
		return 'non-academic';
	}
	return status === 'passed' && grade === null && !isGradePending ? 'non-academic' : 'graded';
}

/** Sessions already taken come before the trimesters still to come */
function compareBoardTerms(a: string, b: string): number {
	const isUpcoming = (name: string) => Number(name.startsWith('Trimester'));
	return isUpcoming(a) - isUpcoming(b) || compareTerms(a, b);
}

/** A wrong table should lose the odd row, never reach the store with values schemas reject */
function isUsableRow(row: RawRow): boolean {
	const hasValidGrade = row.grade === null || (row.grade >= 0 && row.grade <= MAX_ARCHERSHUB_GRADE);
	return (
		Boolean(row.courseCode) && hasValidGrade && row.credits >= 0 && row.credits <= MAX_COURSE_UNITS
	);
}

function parseHTMLTable(html: string): RawRow[] {
	const parser = new DOMParser();
	const doc = parser.parseFromString(html, 'text/html');
	const rows = Array.from(doc.querySelectorAll('table tr'));

	// Column order:
	// [0] Session | [1] Term | [2] College/School Code (course code) |
	// [3] Course (full name) | [4] Type | [5] Credits | [6] INC |
	// [7] Grades | [8] Status
	return rows.slice(1).flatMap((row) => {
		const cells = Array.from(row.querySelectorAll('td')).map((td) => td.textContent?.trim() ?? '');

		if (cells.length < 9) return [];

		const [sessionRaw, term, courseCodeRaw, , , creditsRaw, , gradesRaw, statusRaw] = cells;

		const status = statusRaw.trim().toLowerCase();
		if (!INCLUDE_STATUSES.includes(status)) return [];

		// Session is '-' for curriculum placeholders, so only real enrollments have an
		// academic year here. Credited courses were never enrolled in, and planned ones are kept
		// for the checklist
		const session = sessionRaw.trim().replace(/^'+/, '').replace(/'+$/, '');
		const enrolled = Boolean(session) && session !== '-';
		if (!enrolled && status !== 'credited' && status !== PLANNED_STATUS) return [];

		const credits = parseFloat(creditsRaw);
		if (isNaN(credits)) return [];

		const courseCode = courseCodeRaw.trim();
		const parsedGrade = parseGrade(gradesRaw);
		const grade = status === 'failed' ? (parsedGrade ?? 0) : parsedGrade;
		const type = classifyCourse(courseCode, credits, grade, status, false);

		return [
			{
				term: term.trim(),
				courseCode,
				credits: Math.round(credits),
				grade,
				status,
				type,
				result: type === 'graded' ? 'pending' : STATUS_RESULTS[status],
				enrolled
			}
		];
	});
}

function parseSlottleRows(json: string): RawRow[] {
	const { rows } = SlottleExportSchema.parse(JSON.parse(json));
	const sessions = [...new Set(rows.flatMap((row) => row.session ?? []))].sort(compareTerms);

	// A row with no session (planned, custom or credited) joins the one matching its trimester. A
	// trimester past the last session is still to come, so it stays a term of its own
	const termOf = (row: (typeof rows)[number]) => {
		if (row.session) return row.session;

		const position = Number(row.term.match(/\d+/)?.[0]);
		return sessions[position - 1] ?? row.term;
	};

	return rows.map((row) => {
		const courseCode = row.code.trim();
		const parsedGrade = parseGrade(row.grade);
		const isGradeHidden = row.gradeHidden === true;
		const grade = row.status === 'failed' && !isGradeHidden ? (parsedGrade ?? 0) : parsedGrade;
		// Passed with nothing in the grade column means the grade is not out yet, not pass/fail
		const isGradePending = isGradeHidden || row.grade === '';
		const type = row.uncounted
			? 'non-academic'
			: classifyCourse(courseCode, row.units, grade, row.status, isGradePending);

		return {
			term: termOf(row).trim(),
			courseCode,
			credits: Math.round(row.units),
			grade,
			status: row.status,
			type,
			result: type === 'graded' ? 'pending' : (STATUS_RESULTS[row.status] ?? 'pending'),
			enrolled: row.status !== PLANNED_STATUS
		};
	});
}

function deduplicateRows(rows: RawRow[]): RawRow[] {
	const seen = new Map<string, RawRow>();
	const rank = (row: RawRow) => (row.enrolled ? 2 : 0) + (row.grade !== null ? 1 : 0);

	for (const row of rows) {
		const key = `${row.term}::${row.courseCode}`;
		const existing = seen.get(key);

		if (!existing || rank(row) > rank(existing)) {
			seen.set(key, row);
		}
	}

	return Array.from(seen.values());
}

function toCourse(row: RawRow): Course {
	return {
		id: crypto.randomUUID(),
		name: row.courseCode,
		units: row.credits,
		grade: row.grade,
		type: row.type,
		result: row.result
	};
}

/** The rest of the curriculum, once per course code even when the export repeats a row */
function toChecklistSeeds(rows: RawRow[]): ChecklistSeed[] {
	const planned = rows.filter((r) => r.status === PLANNED_STATUS);
	const seen = new Map(planned.map((r) => [r.courseCode, r]));

	return Array.from(seen.values()).map((r) => ({
		label: r.courseCode,
		units: r.credits,
		type: r.type
	}));
}

export async function parseGradeExport(file: File): Promise<ImportResult> {
	if (file.size > MAX_IMPORT_BYTES) {
		return { status: 'error', message: 'That file is too large to be a grade export.' };
	}

	try {
		const text = (await file.text()).trim();
		const isSlottle = text.startsWith('{');

		if (!isSlottle && (!text.startsWith('<') || !/<table[\s>]/i.test(text))) {
			return {
				status: 'error',
				message: 'File does not appear to be an ArchersHub grade export or a Slottle file.'
			};
		}

		const allRows = isSlottle ? parseSlottleRows(text) : parseHTMLTable(text);
		const raw = allRows.filter(isUsableRow);
		const skipped = allRows.length - raw.length;
		const taken = raw.filter((r) => r.status !== PLANNED_STATUS);
		// Slottle has already merged repeated rows, so two for one course are two real attempts
		const rows = isSlottle ? taken : deduplicateRows(taken);

		if (rows.length === 0) {
			return {
				status: 'empty',
				message: 'No courses found. Make sure you exported from Core Courses.'
			};
		}

		// Slottle's file mirrors its board, so current and planned courses stay in their own terms.
		// The ArchersHub table has no dates for them, so registered courses go after the rest
		const completedRows = isSlottle ? raw : rows.filter((r) => r.status !== 'registered');
		const registeredRows = isSlottle ? [] : rows.filter((r) => r.status === 'registered');

		// Group completed courses by original term name
		const termMap = new Map<string, RawRow[]>();
		for (const row of completedRows) {
			if (!termMap.has(row.term)) termMap.set(row.term, []);
			termMap.get(row.term)!.push(row);
		}

		// Sort and label completed terms
		const terms: Term[] = Array.from(termMap.entries())
			.sort(([a], [b]) => (isSlottle ? compareBoardTerms(a, b) : compareTerms(a, b)))
			.map(([, termRows], index) => ({
				id: crypto.randomUUID(),
				name: `Term ${index + 1}`,
				courses: termRows.map(toCourse)
			}));

		// Append registered courses in their own sequential term with blank (null) grades
		if (registeredRows.length > 0) {
			terms.push({
				id: crypto.randomUUID(),
				name: `Term ${terms.length + 1}`,
				courses: registeredRows.map(toCourse)
			});
		}

		const parsedTerms = z.array(TermSchema).safeParse(terms);
		if (!parsedTerms.success) {
			return { status: 'error', message: 'Some courses in that file could not be read.' };
		}

		return {
			status: 'ok',
			source: isSlottle ? 'slottle' : 'archershub',
			terms: parsedTerms.data,
			checklist: toChecklistSeeds(raw),
			skipped
		};
	} catch (err) {
		console.error('[Nockr] Failed to read grade export:', err);
		return { status: 'error', message: 'That file could not be read.' };
	}
}
