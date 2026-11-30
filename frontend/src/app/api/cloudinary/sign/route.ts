import { NextResponse } from "next/server";
import { signCloudinaryUpload } from "@/lib/cloudinary";

const FOLDER = "deavastore/products";

/** Issue a short-lived signature for a signed, server-authorised image upload. */
export async function POST() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "Cloudinary is not configured on the server." },
      { status: 500 },
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryUpload({ timestamp, folder: FOLDER }, apiSecret);

  // Never return the API secret.
  return NextResponse.json({ cloudName, apiKey, timestamp, signature, folder: FOLDER });
}
