import "server-only";

const FORMATS = new Set(["jpeg", "png", "webp", "avif"]);

/** Turns an uploaded file into a WebP photo. Rejects anything that is not a real image. */
export async function reencodePhoto(bytes: Uint8Array, maxBytes: number) {
  if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
    throw new Error("That photo is too large.");
  }
  const sharp = (await import("sharp")).default;
  const image = sharp(Buffer.from(bytes), { failOn: "error", limitInputPixels: 24_000_000, animated: false });
  const meta = await image.metadata();
  if (!meta.format || !FORMATS.has(meta.format)) {
    throw new Error("Use a JPEG, PNG, WebP, or AVIF photo.");
  }
  const body = await image.rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  return new Uint8Array(body);
}
