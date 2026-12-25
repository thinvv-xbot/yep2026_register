export const MAX_PHOTO_DATA_URL_LENGTH = 150_000;
const MAX_SOURCE_FILE_BYTES = 15 * 1024 * 1024; // 15 MB raw upload cap
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface CompressedPhotoResult {
  dataUrl: string;
  approxBytes: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64Len = dataUrl.length - commaIdx - 1;
  return Math.max(0, Math.floor((base64Len * 3) / 4));
}

async function decodeImage(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function compressPhotoForFirestore(
  file: File
): Promise<CompressedPhotoResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
  }
  if (file.size === 0) {
    throw new Error('Tệp ảnh trống.');
  }
  if (file.size > MAX_SOURCE_FILE_BYTES) {
    throw new Error('Ảnh gốc quá lớn (tối đa 15 MB).');
  }

  const decoded = await decodeImage(file);
  try {
    if (!decoded.width || !decoded.height) {
      throw new Error('Không thể xác định kích thước ảnh.');
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    }

    const maxDimensions = [640, 480, 360];
    const qualities = [0.82, 0.72, 0.62, 0.5];

    for (const maxDim of maxDimensions) {
      const scale = Math.min(1, maxDim / Math.max(decoded.width, decoded.height));
      const targetWidth = Math.max(1, Math.round(decoded.width * scale));
      const targetHeight = Math.max(1, Math.round(decoded.height * scale));
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // Fill light editorial backdrop so transparent PNGs render cleanly as JPEG.
      ctx.fillStyle = '#F4F3EF';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      decoded.draw(ctx, targetWidth, targetHeight);

      for (const quality of qualities) {
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length <= MAX_PHOTO_DATA_URL_LENGTH) {
          return {
            dataUrl,
            approxBytes: estimateDataUrlBytes(dataUrl),
          };
        }
      }
    }

    throw new Error('Không thể nén ảnh xuống kích thước cho phép. Vui lòng chọn ảnh khác.');
  } finally {
    decoded.cleanup();
  }
}

export function isValidPhotoDataUrlClient(value: string): boolean {
  if (!value) return true;
  if (value.length > 160_000) return false;
  return (
    value.startsWith('data:image/jpeg;base64,') ||
    value.startsWith('data:image/webp;base64,') ||
    value.startsWith('data:image/png;base64,')
  );
}
