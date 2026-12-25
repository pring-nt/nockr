import type { UNIVERSITY_PRESETS } from '$lib/constants';

export const SCHOOLS: { mode: keyof typeof UNIVERSITY_PRESETS; label: string; name: string }[] = [
	{ mode: 'dlsu', label: 'DLSU', name: 'De La Salle University' },
	{ mode: 'up', label: 'UP', name: 'University of the Philippines' },
	{ mode: 'ust', label: 'UST', name: 'University of Santo Tomas' },
	{ mode: 'admu', label: 'ADMU', name: 'Ateneo de Manila University' }
];
