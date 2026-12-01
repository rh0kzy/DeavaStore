import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import {
  PRODUCT_UPLOAD_FOLDER,
  SIGNATURE_TTL_SECONDS,
  productPublicId,
  signCloudinaryUpload,
} from "@/lib/cloudinary";
import { bearerToken, checkFirebaseAdmin } from "@/lib/firebase-admin-check";

/**
 * Minimal in-memory per-uid rate limiter: at most MAX_SIGNATURES calls per
 * WINDOW_MS. This is best-effort (per instance, resets on restart); the admin
 * check and the short-lived signature are the real controls.
 */
const MAX_SIGNATURES = 10;
const WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(uid: string, now: number): boolean {
  const entry = hits.get(uid);
  if (!entry || now >= entry.resetAt) {
    hits.set(uid, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_SIGNATURES;
}

/** Issue a short-lived signature for a single, admin-authorised image upload. */
export async function POST(request: Request) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const firebaseApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (!cloudName || !apiKey || !apiSecret || !firebaseApiKey || !projectId) {
    return NextResponse.json(
      { error: "Upload signing is not configured on the server." },
      { status: 500 },
    );
  }

  // Uploading into the products folder is an admin action: the signature must
  // never be handed to an anonymous or non-admin caller.
  const idToken = bearerToken(request.headers.get("authorization"));
  if (!idToken) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const admin = await checkFirebaseAdmin(idToken, firebaseApiKey, projectId);
  if (admin === "invalid-token") {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }
  if (admin === "not-admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  if (admin === "upstream-error") {
    return NextResponse.json({ error: "Could not verify admin access. Please try again." }, { status: 502 });
  }

  // Never keep the raw ID token in memory: use a one-way digest as the key.
  const rateKey = createHash("sha256").update(idToken).digest("hex");
  const now = Date.now();
  if (rateLimited(rateKey, now)) {
    return NextResponse.json(
      { error: "Too many upload signatures. Please try again shortly." },
      { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
    );
  }

  const timestamp = Math.floor(now / 1000);
  const publicId = productPublicId(now);
  const params = { timestamp, folder: PRODUCT_UPLOAD_FOLDER, public_id: publicId };
  const signature = signCloudinaryUpload(params, apiSecret);

  // Never return the API secret. Do not cache a signed response.
  return NextResponse.json(
    {
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder: PRODUCT_UPLOAD_FOLDER,
      publicId,
      expiresIn: SIGNATURE_TTL_SECONDS,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
