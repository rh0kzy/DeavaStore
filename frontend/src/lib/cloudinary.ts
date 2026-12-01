import { createHash, randomUUID } from "node:crypto";

/**
 * Sign Cloudinary upload parameters with the API secret.
 *
 * Cloudinary expects the SHA1 hex digest of the alphabetically sorted
 * `key=value` pairs joined with `&`, with the secret appended at the end.
 * The secret never leaves the server.
 */
export function signCloudinaryUpload(params: Record<string, string | number>, secret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join("&") + secret;
  return createHash("sha1").update(toSign).digest("hex");
}

/** Product images all live in this Cloudinary folder. */
export const PRODUCT_UPLOAD_FOLDER = "deavastore/products";

/**
 * Short validity window for an upload signature (seconds). Cloudinary rejects
 * signatures whose timestamp is too old, so a leaked response cannot be reused
 * indefinitely.
 */
export const SIGNATURE_TTL_SECONDS = 120;

/**
 * Build a deterministic-looking, unguessable public id for a product image.
 * The id is chosen by the server and signed, so a caller cannot redirect an
 * upload into an arbitrary Cloudinary location.
 */
export function productPublicId(now: number = Date.now()): string {
  const seconds = Math.floor(now / 1000);
  return `deavastore/products/${seconds}-${randomUUID().replace(/-/g, "")}`;
}
