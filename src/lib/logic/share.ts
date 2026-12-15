import { toBlob } from 'html-to-image';
import type {
	Course,
	ShareLayoutOptions,
	ShareMessage,
	ShareSubject,
	Term,
	UniversitySettings,
	ValueDisplay
} from '$lib/schemas';
import { computeCGPA, computeTGPA, computeUnitsEarned } from '$lib/logic/gpa';
import { getDeansListTier, getLatinHonorsTier, isNoFailDisqualified } from '$lib/logic/honors';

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
	cgpa: ShareRow | null;
	trend: number[];
}

export interface SharePhoto {
	url: string;
	zoom: number;
	x: number;
	y: number;
	brightness: number;
	contrast: number;
	saturation: number;
}

export const PHOTO_DEFAULTS = {
	zoom: 100,
	x: 50,
	y: 50,
	brightness: 100,
	contrast: 100,
	saturation: 100
};

// Twice the widest canvas, which keeps phone photos small enough for the export to embed
const PHOTO_MAX_EDGE = 2160;

// Kaomoji with combining accents fall apart in the sticker's mono font
export const NOT_EARNED_MESSAGES: Record<ShareMessage, string> = {
	'another-term': 'Another term down (・‿・)',
	'still-climbing': 'Still climbing o(≧▽≦)o',
	'one-step': 'One step closer (ﾉ◕ヮ◕)ﾉ',
	progress: 'Progress is progress (＾▽＾)',
	onward: 'Onward and upward ヽ(・∀・)ﾉ'
};

const THEME_TOKENS = [
	'--base',
	'--surface',
	'--overlay',
	'--muted-color',
	'--subtle',
	'--text',
	'--love',
	'--gold',
	'--rose',
	'--pine',
	'--foam',
	'--iris',
	'--highlight-low',
	'--highlight-med',
	'--highlight-high',
	'--background',
	'--foreground',
	'--card',
	'--card-foreground',
	'--primary',
	'--primary-foreground',
	'--secondary',
	'--secondary-foreground',
	'--muted',
	'--muted-foreground',
	'--accent',
	'--accent-foreground',
	'--destructive',
	'--destructive-foreground',
	'--border',
	'--input',
	'--ring'
] as const;

export function getThemeStyles(): Record<string, string> {
	if (typeof document === 'undefined') return {};
	const computed = getComputedStyle(document.documentElement);
	const styles: Record<string, string> = {};

	for (const token of THEME_TOKENS) {
		const val = computed.getPropertyValue(token).trim();
		if (val) styles[token] = val;
	}

	return styles;
}

export async function loadPhoto(file: File): Promise<string> {
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(bitmap.width, bitmap.height));

	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();

	const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92));
	if (!blob) throw new Error('Photo could not be read');
	return URL.createObjectURL(blob);
}

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => {
			void img
				.decode()
				.catch(() => {})
				.then(() => resolve(img));
		};
		img.onerror = () => reject(new Error('Image failed to load'));
		img.src = src;
	});
}

function supportsCanvasFilter(ctx: CanvasRenderingContext2D): boolean {
	ctx.filter = 'brightness(50%)';
	const supported = ctx.filter === 'brightness(50%)';
	ctx.filter = 'none';
	return supported;
}

function applyImageAdjustments(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	photo: SharePhoto
) {
	if (photo.brightness === 100 && photo.contrast === 100 && photo.saturation === 100) return;

	const imageData = ctx.getImageData(0, 0, width, height);
	const data = imageData.data;
	const b = photo.brightness / 100;
	const c = photo.contrast / 100;
	const s = photo.saturation / 100;
	const intercept = 128 * (1 - c);

	for (let i = 0; i < data.length; i += 4) {
		let r = data[i] * b;
		let g = data[i + 1] * b;
		let bl = data[i + 2] * b;

		r = r * c + intercept;
		g = g * c + intercept;
		bl = bl * c + intercept;

		if (s !== 1) {
			const lum = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
			r = lum + (r - lum) * s;
			g = lum + (g - lum) * s;
			bl = lum + (bl - lum) * s;
		}

		data[i] = Math.min(255, Math.max(0, r));
		data[i + 1] = Math.min(255, Math.max(0, g));
		data[i + 2] = Math.min(255, Math.max(0, bl));
	}

	ctx.putImageData(imageData, 0, 0);
}

export async function captureCanvas(
	el: HTMLElement,
	photo: SharePhoto | null = null
): Promise<Blob> {
	await document.fonts.ready;

	const pixelRatio = 2;

	if (!photo) {
		const blob = await toBlob(el, { pixelRatio });
		if (!blob) throw new Error('Canvas capture returned nothing');
		return blob;
	}

	const stickerBlob = await toBlob(el, {
		pixelRatio,
		filter: (node) => !(node instanceof HTMLElement && 'photoLayer' in node.dataset)
	});
	if (!stickerBlob) throw new Error('Canvas capture returned nothing');

	const stickerUrl = URL.createObjectURL(stickerBlob);
	try {
		const [bgImg, stickerImg] = await Promise.all([loadImage(photo.url), loadImage(stickerUrl)]);

		const width = el.offsetWidth * pixelRatio || stickerImg.naturalWidth;
		const height = el.offsetHeight * pixelRatio || stickerImg.naturalHeight;

		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;

		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Canvas 2D context unavailable');

		// Match CSS object-fit: cover + object-position + transform-origin + scale
		const coverScale = Math.max(width / bgImg.naturalWidth, height / bgImg.naturalHeight);
		const drawW = bgImg.naturalWidth * coverScale;
		const drawH = bgImg.naturalHeight * coverScale;
		const px = photo.x / 100;
		const py = photo.y / 100;
		const offsetX = (width - drawW) * px;
		const offsetY = (height - drawH) * py;
		const originX = width * px;
		const originY = height * py;
		const zoom = photo.zoom / 100;

		const canFilter = supportsCanvasFilter(ctx);

		ctx.save();
		if (canFilter) {
			ctx.filter = `brightness(${photo.brightness}%) contrast(${photo.contrast}%) saturate(${photo.saturation}%)`;
		}
		ctx.translate(originX, originY);
		ctx.scale(zoom, zoom);
		ctx.translate(-originX, -originY);
		ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
		ctx.restore();

		if (!canFilter) {
			applyImageAdjustments(ctx, width, height, photo);
		}

		ctx.drawImage(stickerImg, 0, 0, width, height);

		const outBlob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
		if (!outBlob) throw new Error('Canvas capture returned nothing');
		return outBlob;
	} finally {
		URL.revokeObjectURL(stickerUrl);
	}
}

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

function resolveHonor(tier: { label: string } | null, options: ShareLayoutOptions): string | null {
	if (!options.showHonors) return null;
	if (tier) return tier.label;
	return options.showNotEarnedMessage ? NOT_EARNED_MESSAGES[options.notEarnedMessage] : null;
}

export function buildShareData({
	terms,
	term,
	subject,
	settings,
	options,
	courseModes
}: {
	terms: Term[];
	term: Term | undefined;
	subject: ShareSubject;
	settings: UniversitySettings;
	options: ShareLayoutOptions;
	courseModes: Record<string, ValueDisplay>;
}): ShareData {
	const cgpa = computeCGPA(terms);

	if (subject === 'cumulative' || !term) {
		const tier = isNoFailDisqualified(terms, settings) ? null : getLatinHonorsTier(cgpa, settings);
		return {
			heading: 'Cumulative',
			gpaLabel: 'CGPA',
			gpa: formatGpa(cgpa, options.gpaDisplay),
			honor: resolveHonor(tier, options),
			honorEarned: tier !== null,
			courses: [],
			stats: [
				{ id: 'units', label: 'Units earned', value: String(computeUnitsEarned(terms, settings)) },
				{ id: 'terms', label: 'Terms', value: String(terms.length) }
			],
			cgpa: null,
			trend: options.showTrend ? getTrend(terms, settings) : []
		};
	}

	const tgpa = computeTGPA(term);
	const tier = getDeansListTier(term, tgpa, settings);
	const courses = options.showCourses
		? term.courses.filter((course) => course.type === 'graded' || options.showNonAcademic)
		: [];

	return {
		heading: term.name,
		gpaLabel: 'TGPA',
		gpa: formatGpa(tgpa, options.gpaDisplay),
		honor: resolveHonor(tier, options),
		honorEarned: tier !== null,
		courses: courses.map((course) => ({
			id: course.id,
			label: course.name || 'Untitled Course',
			value: formatCourseGrade(course, courseModes[course.id] ?? options.gradeDisplay),
			isMuted: course.type !== 'graded'
		})),
		stats: [],
		cgpa: options.showCgpa
			? {
					id: 'cgpa',
					label: 'CGPA',
					// Hiding the TGPA shouldn't also blank a CGPA that was asked for
					value: formatGpa(cgpa, options.gpaDisplay === 'masked' ? 'masked' : 'full')
				}
			: null,
		trend: options.showTrend
			? getTrend(terms.slice(0, terms.findIndex((t) => t.id === term.id) + 1), settings)
			: []
	};
}
