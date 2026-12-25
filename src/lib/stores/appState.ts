import { z } from 'zod';
import {
	AppStateSchema,
	ChecklistItemSchema,
	CourseResultSchema,
	CourseTypeSchema,
	MAX_COURSE_UNITS,
	UniversitySettingsSchema,
	type AppState,
	type UISettings,
	type UniversityMode,
	type UniversitySettings
} from '$lib/schemas';
import { DLSU_PRESET, UNIVERSITY_PRESETS } from '$lib/constants';
import { defaultChecklist, isUntouchedChecklist } from '$lib/logic/checklist';
import { clearInvalidGrades, repairState } from '$lib/logic/validation';
import { persistedStore, STORAGE_KEYS } from './persist';

type SavedJson = Record<string, unknown> | null;

/**
 * Hydrates and syncs saved university settings with master preset definitions.
 * Automatically updates preset values for existing users without resetting custom modes.
 */
function syncUniversitySettings(rawSettings: unknown): UniversitySettings {
	if (!rawSettings || typeof rawSettings !== 'object') return DLSU_PRESET;

	const { mode } = rawSettings as { mode?: unknown };
	if (mode === 'custom') {
		const parsed = UniversitySettingsSchema.safeParse(rawSettings);
		if (parsed.success) return parsed.data;

		const merged = UniversitySettingsSchema.safeParse({
			...DLSU_PRESET,
			...rawSettings,
			mode: 'custom'
		});
		return merged.success ? merged.data : DLSU_PRESET;
	}

	if (typeof mode === 'string' && Object.hasOwn(UNIVERSITY_PRESETS, mode)) {
		return UniversitySettingsSchema.parse(
			UNIVERSITY_PRESETS[mode as keyof typeof UNIVERSITY_PRESETS]
		);
	}
	return DLSU_PRESET;
}

const SavedStateSchema = AppStateSchema.transform((state) => ({
	...state,
	universitySettings: syncUniversitySettings(state.universitySettings)
}));

/** Spreading null, a number or a list still gives an object, so a broken entry keeps its place */
const asObject = (value: unknown) => ({ ...(value as object) });

const RecoveredCourseSchema = z.preprocess(
	asObject,
	z.object({
		id: z.string().catch(() => crypto.randomUUID()),
		name: z.string().catch(''),
		units: z.number().int().min(0).max(MAX_COURSE_UNITS).catch(3),
		grade: z.number().nullable().catch(null),
		type: CourseTypeSchema.catch('graded'),
		result: CourseResultSchema.catch('pending')
	})
);

const RecoveredTermSchema = z.preprocess(
	asObject,
	z.object({
		id: z.string().catch(() => crypto.randomUUID()),
		name: z.string().catch('Untitled Term'),
		courses: z.array(RecoveredCourseSchema).catch([])
	})
);

/** Renames the fields of the GE checklist, which Zod would otherwise strip and lose */
function migrateState(json: SavedJson): SavedJson {
	if (!json || json.geChecklist === undefined) return json;

	const { geChecklist, ...state } = json;
	const { gePanelOpen, ...ui } = (state.ui ?? {}) as Record<string, unknown>;

	return {
		...state,
		courseChecklist: geChecklist,
		ui: { ...ui, checklistPanelOpen: gePanelOpen },
		version: '1.3.0'
	};
}

function buildFreshState(): AppState {
	return AppStateSchema.parse({
		universitySettings: DLSU_PRESET,
		customSettingsCache: undefined,
		courseChecklist: defaultChecklist(DLSU_PRESET.mode)
	});
}

/** The theme store reads a legacy theme later, so it is copied out before the state is saved */
function extractLegacyTheme(json: SavedJson) {
	if (!json?.theme || localStorage.getItem(STORAGE_KEYS.theme)) return;

	try {
		localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(json.theme));
	} catch (e) {
		console.warn('[Nockr] Legacy theme extraction failed:', e);
	}
}

/** Rebuilds a state that failed validation field by field, so the terms and courses survive */
function recoverState(json: SavedJson): AppState {
	const terms = z.array(RecoveredTermSchema).catch([]).parse(json?.terms);
	const universitySettings = syncUniversitySettings(json?.universitySettings);
	const courseChecklist = Array.isArray(json?.courseChecklist)
		? json.courseChecklist.flatMap((item) => ChecklistItemSchema.safeParse(item).data ?? [])
		: defaultChecklist(universitySettings.mode);
	const customSettingsCache = UniversitySettingsSchema.safeParse(json?.customSettingsCache).data;

	const recovered = { terms, universitySettings, customSettingsCache, courseChecklist };
	const parsed = AppStateSchema.safeParse({ ...json, ...recovered });
	return parsed.data ?? { ...buildFreshState(), ...recovered };
}

function getInitialState(): AppState {
	if (typeof localStorage === 'undefined') return buildFreshState();

	try {
		const raw = localStorage.getItem(STORAGE_KEYS.state);
		if (!raw) return buildFreshState();

		const json = migrateState(JSON.parse(raw) as SavedJson);
		extractLegacyTheme(json);

		const parsed = SavedStateSchema.safeParse(json);
		if (parsed.success) return parsed.data;

		console.warn(
			'[Nockr] Saved state schema mismatch, running field-level recovery:',
			parsed.error.issues
		);
		return recoverState(json);
	} catch (error) {
		console.warn('[Nockr] Failed to read state from localStorage:', error);
		return buildFreshState();
	}
}

/** Reads what another tab saved */
function readTabState(json: unknown): AppState | null {
	const parsed = SavedStateSchema.safeParse(migrateState(json as SavedJson));
	if (parsed.success) return repairState(parsed.data);

	console.warn('[Nockr] Multi-tab sync payload invalid:', parsed.error);
	return null;
}

function createAppStore() {
	const initialState = repairState(getInitialState());
	const { syncTabs, ...store } = persistedStore(STORAGE_KEYS.state, initialState);
	const { set, update } = store;

	// Persist synchronized state immediately to migrate legacy localStorage values
	set(initialState);
	syncTabs(buildFreshState, readTabState);

	return {
		...store,

		selectUniversity(mode: UniversityMode) {
			update((state) => {
				const { universitySettings: current, customSettingsCache, courseChecklist } = state;
				if (mode === 'custom') {
					return { ...state, universitySettings: { ...(customSettingsCache ?? current), mode } };
				}

				return {
					...state,
					customSettingsCache: current.mode === 'custom' ? { ...current } : customSettingsCache,
					universitySettings: { ...UNIVERSITY_PRESETS[mode] },
					courseChecklist: isUntouchedChecklist(courseChecklist)
						? defaultChecklist(mode)
						: courseChecklist
				};
			});
		},

		setUi(changes: Partial<UISettings>) {
			update((state) => ({ ...state, ui: { ...state.ui, ...changes } }));
		},

		setProgramUnits(totalProgramUnits: number) {
			update((state) => ({
				...state,
				totalProgramUnits,
				ui: { ...state.ui, hasConfirmedUnits: true }
			}));
		},

		resetChecklist() {
			update((state) => ({
				...state,
				courseChecklist: defaultChecklist(state.universitySettings.mode)
			}));
		},

		reset() {
			set(buildFreshState());
		},

		/**
		 * Reads a backup through the same migration and validation as saved state, without applying
		 * it. Every field has a default, so anything without terms would otherwise pass as empty.
		 */
		readBackup(json: unknown): { state: AppState; clearedGrades: number } | null {
			const migrated = migrateState(json as SavedJson);
			if (!Array.isArray(migrated?.terms)) return null;

			const parsed = SavedStateSchema.safeParse(migrated);
			if (!parsed.success) return null;

			const state = repairState(parsed.data);
			const { terms, cleared } = clearInvalidGrades(state.terms, state.universitySettings);
			return { state: { ...state, terms }, clearedGrades: cleared };
		}
	};
}

export const appStore = createAppStore();
