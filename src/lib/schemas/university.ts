import { z } from 'zod';
import { boundedText, MAX_ID, MAX_LABEL } from './limits';

export const HonorTierSchema = z.object({
	id: boundedText(MAX_ID),
	label: boundedText(MAX_LABEL),
	lowerBound: z.number(),
	upperBound: z.number()
});

export const UniversitySettingsSchema = z.object({
	mode: z.enum(['dlsu', 'up', 'ust', 'admu', 'custom']).default('dlsu'),
	gradeDirection: z.enum(['ascending', 'descending']).default('ascending'),
	gradeMin: z.number().default(0),
	gradeMax: z.number().default(4),
	failingGrade: z.number().nullable().default(0.0),
	gradeStep: z.number().default(0.5),

	deansListEnabled: z.boolean().default(true),
	deansListLabel: boundedText(MAX_LABEL).default("Dean's List"),
	deansListTiers: z.array(HonorTierSchema).default([]),

	deansListMinUnits: z.number().default(0),
	deansListMinCourseGrade: z.number().nullable().default(null),

	latinHonorsEnabled: z.boolean().default(true),
	latinHonorsLabel: boundedText(MAX_LABEL).default('Latin Honors'),
	latinHonorsTiers: z.array(HonorTierSchema).default([]),
	latinHonorsNoFailPolicy: z.boolean().default(true)
});

export type HonorTier = z.infer<typeof HonorTierSchema>;
export type UniversitySettings = z.infer<typeof UniversitySettingsSchema>;
export type UniversityMode = UniversitySettings['mode'];
