// Shrink photos in the browser before upload. Vercel functions reject request
// bodies over ~4.5 MB, and phone photos are often larger than that on their own.
// Not used for painting uploads, which keep full quality.

const SMALL_ENOUGH = 1.5 * 1024 * 1024;

// Returns a JPEG File no larger than `maxSize` px on its longest side.
// Small JPEGs are returned untouched to avoid a needless re-encode.
export async function resizeImage(file, { maxSize = 2000, quality = 0.85 } = {}) {
  if (file.type === "image/jpeg" && file.size <= SMALL_ENOUGH) return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // flatten PNG transparency onto white for JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Image conversion failed"))), "image/jpeg", quality)
  );
  canvas.width = canvas.height = 0; // release the pixel buffer now rather than at GC
  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([blob], name, { type: "image/jpeg" });
}

export const resizeImages = (files) => Promise.all(files.map((f) => resizeImage(f)));
