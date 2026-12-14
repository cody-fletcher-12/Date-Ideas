/**
 * Shrinks a photo in the browser before upload: longest side ~1600px, JPEG,
 * stepping quality down until it is under maxBytes (500 KB by default).
 */
export async function resizeImage(
  file: File,
  { maxSide = 1600, maxBytes = 500 * 1024 }: { maxSide?: number; maxBytes?: number } = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  let scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));

  for (let attempt = 0; attempt < 4; attempt++) {
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not available");
    ctx.drawImage(bitmap, 0, 0, width, height);

    for (const quality of [0.82, 0.72, 0.62, 0.5]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= maxBytes) {
        bitmap.close();
        return { blob, width, height };
      }
    }
    scale *= 0.8;
  }
  bitmap.close();
  throw new Error("Couldn't make that photo small enough");
}
