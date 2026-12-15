import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { isAllowedEmail } from "@/lib/allowlist";

/**
 * Issues short-lived tokens so the browser can upload photos straight to
 * Vercel Blob. The photo row is saved afterwards by the attachPhoto action
 * (onUploadCompleted doesn't run on localhost).
 */
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error("Photo upload: BLOB_READ_WRITE_TOKEN is not set");
    return NextResponse.json(
      { error: "Photo storage isn't set up: connect a Blob store to the Vercel project, then redeploy." },
      { status: 500 },
    );
  }
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const me = await getCurrentUser();
        if (!me || !isAllowedEmail(me.email)) throw new Error("Not signed in");
        return {
          allowedContentTypes: ["image/jpeg", "image/webp", "image/png"],
          maximumSizeInBytes: 2 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (error) {
    console.error("Photo upload failed", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
