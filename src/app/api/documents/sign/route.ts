import { NextResponse } from "next/server";
import { requireRole } from "@/lib/rbac";

// POST /api/documents/sign — returns Cloudinary signed upload params
// The client uploads directly to Cloudinary (not proxied through this API)
export async function POST() {
  const { error } = await requireRole(["ADMIN", "HR_MANAGER", "EMPLOYEE"]);
  if (error) return error;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET." },
      { status: 503 }
    );
  }

  const { v2: cloudinary } = await import("cloudinary");
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });

  const timestamp = Math.round(Date.now() / 1000);
  const folder = "hr-documents";

  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    apiSecret
  );

  return NextResponse.json({ timestamp, signature, apiKey, cloudName, folder });
}
