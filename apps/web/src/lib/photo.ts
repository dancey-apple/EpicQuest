/** Longest side of a proof photo after resizing. Plenty to see a made bed. */
const MAX_SIDE = 1280;
const QUALITY = 0.8;

/**
 * Shrinks a camera photo to a small JPEG in the browser, so uploads are quick
 * on a phone connection and stay well under the server's size limit. This
 * also drops the photo's metadata, like its GPS location.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas isn't available");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't read that photo"))), "image/jpeg", QUALITY),
  );
}
