/* Prepares a picture for a post: checks the type, shrinks big photos and re-encodes them, so a 12 MB phone
   photo becomes a few hundred KB before it is uploaded. Runs in the browser only. */

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // the same limit the Storage bucket enforces
const MAX_SIDE = 1600;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export type PreparedImage = { blob: Blob; type: string; ext: string };

async function loadSource(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; done: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
    } catch {
      /* fall back to an <img> element */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('That file could not be read as an image.'));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!ACCEPTED.includes(file.type)) throw new Error('Please choose a JPG, PNG, WebP or GIF picture.');

  // GIFs are kept as they are, so they stay animated.
  if (file.type === 'image/gif') {
    if (file.size > MAX_IMAGE_BYTES) throw new Error('A GIF has to be under 3 MB.');
    return { blob: file, type: 'image/gif', ext: 'gif' };
  }

  const { source, width, height, done } = await loadSource(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot resize pictures.');

    for (const quality of [0.82, 0.7, 0.55]) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(source, 0, 0, w, h);
      let blob = await toBlob(canvas, 'image/webp', quality);
      if (!blob || blob.type !== 'image/webp') {
        // This browser cannot write WebP: use JPEG on a white background (JPEG has no transparency).
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
        blob = await toBlob(canvas, 'image/jpeg', quality);
      }
      if (blob && blob.size <= MAX_IMAGE_BYTES) {
        return blob.type === 'image/webp'
          ? { blob, type: 'image/webp', ext: 'webp' }
          : { blob, type: 'image/jpeg', ext: 'jpg' };
      }
    }
    throw new Error('That picture is too large, even after shrinking. Try a smaller one.');
  } finally {
    done();
  }
}
