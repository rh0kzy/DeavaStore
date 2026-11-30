import { createHash } from "node:crypto";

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
