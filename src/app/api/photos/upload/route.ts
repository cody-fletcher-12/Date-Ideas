import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { isAllowedEmail } from "@/lib/allowlist";
import { blobConfigured } from "@/lib/blob";

const ALLOWED_TYPES = ["image/jpeg", "image/webp", "image/png"];
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Hands the browser a short-lived presigned URL so it can upload a photo
 * straight to Vercel Blob. Works with both kinds of Blob store auth:
 * the newer OIDC setup (BLOB_STORE_ID, which Vercel adds when you connect a
 * store) and the older BLOB_READ_WRITE_TOKEN.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!blobConfigured()) {
    console.error("Photo upload: no Blob store connected (BLOB_STORE_ID / BLOB_READ_WRITE_TOKEN missing)");
    return NextResponse.json(
      { error: "Photo storage isn't set up: connect a Blob store to the Vercel project, then redeploy." },
      { status: 500 },
    );
  }

  const body = (await request.json()) as HandleUploadPresignedBody;
  try {
    const json = await handleUploadPresigned({
      body,
      request,
      // Only used to verify upload-completed callbacks, which we don't request.
      // Older token-only stores don't have the key, so give a placeholder (any
      // stray callback then fails verification, which is what we want).
      webhookPublicKey: process.env.BLOB_WEBHOOK_PUBLIC_KEY || "none",
      getSignedToken: async (pathname) => {
        const me = await getCurrentUser();
        if (!me || !isAllowedEmail(me.email)) throw new Error("Not signed in");
        if (!pathname.startsWith("ideas/")) throw new Error("Invalid photo path");
        const token = await issueSignedToken({
          pathname,
          operations: ["put"],
          validUntil: Date.now() + 10 * 60 * 1000,
          allowedContentTypes: ALLOWED_TYPES,
          maximumSizeInBytes: MAX_BYTES,
        });
        return { token, urlOptions: { addRandomSuffix: true } };
      },
    });
    return NextResponse.json(json);
  } catch (error) {
    console.error("Photo upload failed", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
