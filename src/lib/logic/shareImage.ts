import { toBlob } from 'html-to-image';

export const PHOTO_DEFAULTS = {
	zoom: 100,
	x: 50,
	y: 50,
	brightness: 100,
	contrast: 100,
	saturation: 100
};

export type SharePhoto = typeof PHOTO_DEFAULTS & { url: string };

// Twice the widest canvas, which keeps phone photos small enough for the export to embed
const PHOTO_MAX_EDGE = 2160;
const PHOTO_QUALITY = 0.92;
const PIXEL_RATIO = 2;

/** The photo's adjustments, written the same way for CSS and for a canvas */
export function photoFilter({ brightness, contrast, saturation }: SharePhoto): string {
	return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
}

async function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
	const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));
	if (!blob) throw new Error('Canvas returned no image');
	return blob;
}

export async function loadPhoto(file: File): Promise<string> {
	const bitmap = await createImageBitmap(file);
	const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(bitmap.width, bitmap.height));

	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);
	canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();

	return URL.createObjectURL(await canvasToBlob(canvas, 'image/jpeg', PHOTO_QUALITY));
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

/** Does by hand what `photoFilter` does, for Safari, which has no canvas filters */
function adjustPixels(ctx: CanvasRenderingContext2D, photo: SharePhoto) {
	const { width, height } = ctx.canvas;
	const brightness = photo.brightness / 100;
	const contrast = photo.contrast / 100;
	const saturation = photo.saturation / 100;
	if (brightness === 1 && contrast === 1 && saturation === 1) return;

	const intercept = 128 * (1 - contrast);
	const tone = (value: number) => value * brightness * contrast + intercept;
	const saturate = (value: number, luminance: number) =>
		saturation === 1 ? value : luminance + (value - luminance) * saturation;

	// Writing to image data rounds and clamps to 0-255 by itself
	const imageData = ctx.getImageData(0, 0, width, height);
	const { data } = imageData;
	for (let i = 0; i < data.length; i += 4) {
		const red = tone(data[i]);
		const green = tone(data[i + 1]);
		const blue = tone(data[i + 2]);
		const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;

		data[i] = saturate(red, luminance);
		data[i + 1] = saturate(green, luminance);
		data[i + 2] = saturate(blue, luminance);
	}
	ctx.putImageData(imageData, 0, 0);
}

/** Matches CSS object-fit: cover + object-position + transform-origin + scale */
function drawPhoto(ctx: CanvasRenderingContext2D, image: HTMLImageElement, photo: SharePhoto) {
	const { width, height } = ctx.canvas;
	const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
	const drawWidth = image.naturalWidth * coverScale;
	const drawHeight = image.naturalHeight * coverScale;
	const [x, y, zoom] = [photo.x / 100, photo.y / 100, photo.zoom / 100];
	const canFilter = supportsCanvasFilter(ctx);

	ctx.save();
	if (canFilter) ctx.filter = photoFilter(photo);
	ctx.translate(width * x, height * y);
	ctx.scale(zoom, zoom);
	ctx.translate(-width * x, -height * y);
	ctx.drawImage(image, (width - drawWidth) * x, (height - drawHeight) * y, drawWidth, drawHeight);
	ctx.restore();

	if (!canFilter) adjustPixels(ctx, photo);
}

export async function captureCanvas(el: HTMLElement, photo: SharePhoto | null): Promise<Blob> {
	await document.fonts.ready;

	const sticker = await toBlob(el, {
		pixelRatio: PIXEL_RATIO,
		// The photo is drawn separately below, because phones leave it out of the capture
		filter: (node) => !(node instanceof HTMLElement && 'photoLayer' in node.dataset)
	});
	if (!sticker) throw new Error('Canvas capture returned nothing');
	if (!photo) return sticker;

	const stickerUrl = URL.createObjectURL(sticker);
	try {
		const [photoImage, stickerImage] = await Promise.all([
			loadImage(photo.url),
			loadImage(stickerUrl)
		]);

		const canvas = document.createElement('canvas');
		canvas.width = el.offsetWidth * PIXEL_RATIO || stickerImage.naturalWidth;
		canvas.height = el.offsetHeight * PIXEL_RATIO || stickerImage.naturalHeight;

		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Canvas 2D context unavailable');

		drawPhoto(ctx, photoImage, photo);
		ctx.drawImage(stickerImage, 0, 0, canvas.width, canvas.height);
		return await canvasToBlob(canvas, 'image/png');
	} finally {
		URL.revokeObjectURL(stickerUrl);
	}
}
