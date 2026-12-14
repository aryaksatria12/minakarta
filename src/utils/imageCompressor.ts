export interface ConstrainedDimensions {
  width: number;
  height: number;
}

/**
 * Computes proportional width & height bounded by maxDimension on the longest side.
 */
export function calculateConstrainedDimensions(
  width: number,
  height: number,
  maxDimension = 1000
): ConstrainedDimensions {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { width: maxDimension, height: maxDimension };
  }
  const longestSide = Math.max(width, height);
  if (longestSide <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export interface CompressedImageResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error('Gagal mengompresi gambar ke format JPEG.'));
          return;
        }
        resolve(result);
      },
      'image/jpeg',
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Gagal membaca hasil kompresi gambar.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresses an uploaded image client-side via HTML5 Canvas:
 * - Max width/height: 1000px preserving original aspect ratio
 * - Output format: image/jpeg (quality 0.78, stepping down if needed to stay under 250 KB)
 */
export async function compressImageToJpeg(
  file: File,
  maxDimension = 1000,
  initialQuality = 0.78,
  maxBytes = 250 * 1024
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, atau WebP).');
  }

  const imageBitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Gagal membaca gambar untuk kompresi.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Gagal memuat berkas gambar.'));
    reader.readAsDataURL(file);
  });

  const { width: targetWidth, height: targetHeight } = calculateConstrainedDimensions(
    imageBitmap.width,
    imageBitmap.height,
    maxDimension
  );

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung Canvas 2D untuk kompresi gambar.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);

  const qualitySteps = [initialQuality, 0.75, 0.68, 0.6];
  let blob = await canvasToJpegBlob(canvas, qualitySteps[0]);
  for (let i = 1; i < qualitySteps.length && blob.size > maxBytes; i++) {
    blob = await canvasToJpegBlob(canvas, qualitySteps[i]);
  }

  const dataUrl = await blobToDataUrl(blob);

  return {
    blob,
    dataUrl,
    width: targetWidth,
    height: targetHeight,
    originalBytes: file.size,
    compressedBytes: blob.size,
  };
}
