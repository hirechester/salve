const key = 'salve:local-wallpaper';
const maxLength = 2_000_000;

export function readLocalWallpaper(): string | null {
  try {
    const image = localStorage.getItem(key);
    return image && image.length <= maxLength && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image) ? image : null;
  } catch { return null; }
}

// Decode and resize entirely on this device. Only the still image is retained;
// neither the original file, its filename nor metadata is sent to a server.
export async function prepareLocalWallpaper(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
    throw new Error('Choose a JPG, PNG, WebP, or AVIF image.');
  }
  if (file.size > 15 * 1024 * 1024) throw new Error('Choose an image smaller than 15 MB.');
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error('This image could not be opened. Try a JPG or PNG.'); }
  try {
    const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not prepare the image.');
    context.fillStyle = '#26392f';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.75, 0.6, 0.45]) {
      const image = canvas.toDataURL('image/jpeg', quality);
      if (image.length <= maxLength) return image;
    }
    throw new Error('This image is too large to save. Try a smaller image.');
  } finally { bitmap.close(); }
}

export function saveLocalWallpaper(image: string | null) {
  // Do not silently accept a failed write: the previous image stays intact.
  try {
    if (image) localStorage.setItem(key, image);
    else localStorage.removeItem(key);
  } catch { throw new Error('Your browser could not save this image. Free some browser storage or try a smaller image.'); }
}
