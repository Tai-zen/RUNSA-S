const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const COMPRESS_THRESHOLD_BYTES = 1.2 * 1024 * 1024;
const MAX_DIMENSION_PX = 1920;

const RASTER_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function getExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to read the selected image file.'));
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Downscales and compresses large raster photos (JPEG/PNG/WebP) client-side so
 * uploads stay well within proxy and storage size limits without losing visual clarity.
 * Leaves PDFs, GIFs, SVGs, and already-compact images untouched.
 */
export async function prepareFileForUpload(file: File): Promise<File> {
  const ext = getExtension(file.name);
  const isRaster =
    RASTER_EXTENSIONS.has(ext) ||
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp';

  if (!isRaster) {
    if (file.size > MAX_UPLOAD_BYTES) {
      throw new Error('File exceeds the 10 MB limit. Please choose a smaller file.');
    }
    return file;
  }

  // Try optimizing large images (or PNGs/JPEGs > 1.2 MB)
  if (file.size <= COMPRESS_THRESHOLD_BYTES) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const maxSide = Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const scale = maxSide > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / maxSide : 1;
    const targetW = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const targetH = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outputMime = file.type === 'image/png' || ext === '.png' ? 'image/webp' : 'image/jpeg';
    const outputExt = outputMime === 'image/webp' ? '.webp' : '.jpg';
    const blob = await canvasToBlob(canvas, outputMime, 0.84);

    if (!blob || blob.size >= file.size) {
      if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error('Image exceeds the 10 MB limit. Please choose a smaller image.');
      }
      return file;
    }

    const baseName = ext ? file.name.slice(0, -ext.length) : file.name;
    const nextFile = new File([blob], `${baseName || 'photo'}${outputExt}`, {
      type: outputMime,
      lastModified: Date.now(),
    });

    if (nextFile.size > MAX_UPLOAD_BYTES) {
      throw new Error('Image is still larger than 10 MB after compression. Please resize it first.');
    }

    return nextFile;
  } catch (err) {
    if (err instanceof Error && err.message.includes('10 MB')) {
      throw err;
    }
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
