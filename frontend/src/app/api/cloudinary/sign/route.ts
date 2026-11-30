import { NextResponse } from "next/server";
import { signCloudinaryUpload } from "@/lib/cloudinary";
import { bearerToken, checkFirebaseAdmin } from "@/lib/firebase-admin-check";

const FOLDER = "deavastore/products";

/** Issue a short-lived signature for a signed, admin-authorised image upload. */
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

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryUpload({ timestamp, folder: FOLDER }, apiSecret);

  // Never return the API secret. Do not cache a signed response.
  return NextResponse.json(
    { cloudName, apiKey, timestamp, signature, folder: FOLDER },
    { headers: { "Cache-Control": "no-store" } },
  );
}
