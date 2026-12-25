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

const PLANNED_STATUS = 'yet to register';
const MAX_ARCHERSHUB_GRADE = 4;

const StatusSchema = z.enum(['passed', 'failed', 'registered', 'credited', PLANNED_STATUS]);
type Status = z.infer<typeof StatusSchema>;

/** A course as it will be saved, along with what decides where it goes */
interface RawRow extends Omit<Course, 'id'> {
	term: string;
	status: Status;
	enrolled: boolean;
}

const STATUS_RESULTS: Record<Status, CourseResult> = {
	passed: 'passed',
	failed: 'failed',
	credited: 'passed',
	registered: 'pending',
	[PLANNED_STATUS]: 'pending'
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
			status: StatusSchema,
			gradeHidden: z.boolean().optional(),
			session: z.string().optional(),
			uncounted: z.boolean().optional()
		})
	)
});

/** The export wraps some values in quotes so spreadsheets keep them as text */
function stripQuotes(raw: string): string {
	return raw.trim().replace(/^'+|'+$/g, '');
}

function parseGrade(raw: string): number | null {
	const grade = parseFloat(stripQuotes(raw));
	return isNaN(grade) ? null : grade;
}

/** Orders "Trimester 2" before "Trimester 10", and "AY 2024-2025 Term 3" before the year after */
function compareTerms(a: string, b: string): number {
	const numbers = (name: string) => name.match(/\d+/g)?.map(Number) ?? [999];
	const [left, right] = [numbers(a), numbers(b)];
	const index = left.findIndex((value, i) => value !== right[i]);

	return index === -1 ? left.length - right.length : left[index] - (right[index] ?? 0);
}

/** What the ArchersHub table and Slottle's file both say about a course */
interface RowSource {
	term: string;
	code: string;
	units: number;
	grade: string;
	status: Status;
	enrolled: boolean;
	isGradeHidden?: boolean;
	uncounted?: boolean;
}

function classifyCourse(
	{ code, units, status, uncounted }: RowSource,
	isPassedWithoutGrade: boolean
): CourseType {
	if (uncounted) return 'non-academic';
	if (status === 'credited') return 'credited';

	// 0-credit courses (SAS, LASARE, NSTP orientations) and pass/fail courses with no
	// numeric grade (PASSED, E) carry no GPA weight. LCLS (Lasallian Studies 1/2/3) and
	// NSTP have credits but are not counted toward GPA per DLSU policy
	const hasNoWeight = units === 0 || code === 'LCLCSTOW' || /^(LCLS|NSTP)/.test(code);
	return hasNoWeight || isPassedWithoutGrade ? 'non-academic' : 'graded';
}

function toRow(source: RowSource, isGradePending: boolean): RawRow {
	const { term, code, units, status, enrolled, isGradeHidden } = source;
	const parsedGrade = parseGrade(source.grade);
	const grade = status === 'failed' && !isGradeHidden ? (parsedGrade ?? 0) : parsedGrade;
	const type = classifyCourse(source, status === 'passed' && grade === null && !isGradePending);
	const result = type === 'graded' ? 'pending' : STATUS_RESULTS[status];

	return { term, name: code, units: Math.round(units), grade, type, result, status, enrolled };
}

/** Sessions already taken come before the trimesters still to come */
function compareBoardTerms(a: string, b: string): number {
	const isUpcoming = (name: string) => Number(name.startsWith('Trimester'));
	return isUpcoming(a) - isUpcoming(b) || compareTerms(a, b);
}

/** A wrong table should lose the odd row, never reach the store with values schemas reject */
function isUsableRow({ name, grade, units }: RawRow): boolean {
	const hasValidGrade = grade === null || (grade >= 0 && grade <= MAX_ARCHERSHUB_GRADE);
	return Boolean(name) && hasValidGrade && units >= 0 && units <= MAX_COURSE_UNITS;
}

function parseHTMLTable(html: string): RawRow[] {
	const doc = new DOMParser().parseFromString(html, 'text/html');
	const rows = Array.from(doc.querySelectorAll('table tr'));

	// Column order:
	// [0] Session | [1] Term | [2] College/School Code (course code) |
	// [3] Course (full name) | [4] Type | [5] Credits | [6] INC |
	// [7] Grades | [8] Status
	return rows.slice(1).flatMap((row) => {
		const cells = Array.from(row.querySelectorAll('td')).map((td) => td.textContent?.trim() ?? '');
		if (cells.length < 9) return [];

		const [sessionRaw, term, code, , , creditsRaw, , grade, statusRaw] = cells;

		const { data: status } = StatusSchema.safeParse(statusRaw.toLowerCase());
		if (!status) return [];

		// Session is '-' for curriculum placeholders, so only real enrollments have an
		// academic year here. Credited courses were never enrolled in, and planned ones are kept
		// for the checklist
		const session = stripQuotes(sessionRaw);
		const enrolled = Boolean(session) && session !== '-';
		if (!enrolled && status !== 'credited' && status !== PLANNED_STATUS) return [];

		const units = parseFloat(creditsRaw);
		if (isNaN(units)) return [];

		return [toRow({ term, code, units, grade, status, enrolled }, false)];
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
		const isGradeHidden = row.gradeHidden === true;
		return toRow(
			{
				...row,
				term: termOf(row).trim(),
				code: row.code.trim(),
				enrolled: row.status !== PLANNED_STATUS,
				isGradeHidden
			},
			// Passed with nothing in the grade column means the grade is not out yet, not pass/fail
			isGradeHidden || row.grade === ''
		);
	});
}

/** Keeps one attempt per course and term, preferring an enrolled one and then a graded one */
function deduplicateRows(rows: RawRow[]): RawRow[] {
	const seen = new Map<string, RawRow>();
	const rank = (row: RawRow) => (row.enrolled ? 2 : 0) + (row.grade !== null ? 1 : 0);

	for (const row of rows) {
		const key = `${row.term}::${row.name}`;
		const existing = seen.get(key);
		if (!existing || rank(row) > rank(existing)) seen.set(key, row);
	}

	return Array.from(seen.values());
}

function groupByTerm(rows: RawRow[], compare: (a: string, b: string) => number): RawRow[][] {
	const groups = new Map<string, RawRow[]>();
	for (const row of rows) {
		const group = groups.get(row.term);
		if (group) group.push(row);
		else groups.set(row.term, [row]);
	}

	return Array.from(groups.entries())
		.sort(([a], [b]) => compare(a, b))
		.map(([, group]) => group);
}

/**
 * Slottle's file mirrors its board, so current and planned courses stay in their own terms. The
 * ArchersHub table has no dates for them, so registered courses go in one term after the rest.
 */
function arrangeTerms(taken: RawRow[], usable: RawRow[], isSlottle: boolean): RawRow[][] {
	if (isSlottle) return groupByTerm(usable, compareBoardTerms);

	const completed = taken.filter((r) => r.status !== 'registered');
	const registered = taken.filter((r) => r.status === 'registered');
	const groups = groupByTerm(completed, compareTerms);
	return registered.length > 0 ? [...groups, registered] : groups;
}

/** The rest of the curriculum, once per course code even when the export repeats a row */
function toChecklistSeeds(rows: RawRow[]): ChecklistSeed[] {
	const planned = rows.filter((r) => r.status === PLANNED_STATUS);
	const seen = new Map(planned.map((r) => [r.name, r]));
	return Array.from(seen.values(), ({ name, units, type }) => ({ label: name, units, type }));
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

		const terms = arrangeTerms(rows, raw, isSlottle).map((courses, index) => ({
			id: crypto.randomUUID(),
			name: `Term ${index + 1}`,
			courses: courses.map((row) => ({ ...row, id: crypto.randomUUID() }))
		}));

		// The schema also drops the fields that only sorted the rows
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
