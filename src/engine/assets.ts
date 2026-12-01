const cache = new Map<string, Promise<HTMLImageElement>>();

/** Loads an image from a path relative to the site root (works with any Vite `base`). */
export function loadImage(src: string): Promise<HTMLImageElement> {
  const url = `${import.meta.env.BASE_URL}${src}`;
  let pending = cache.get(url);
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
      img.src = url;
    });
    cache.set(url, pending);
  }
  return pending;
}

/** Loads a record of images in parallel, keeping the same keys. */
export async function loadImages<K extends string>(
  sources: Record<K, { src: string }>,
): Promise<Record<K, HTMLImageElement>> {
  const keys = Object.keys(sources) as K[];
  const images = await Promise.all(keys.map((key) => loadImage(sources[key].src)));
  const out = {} as Record<K, HTMLImageElement>;
  keys.forEach((key, i) => {
    out[key] = images[i]!;
  });
  return out;
}
