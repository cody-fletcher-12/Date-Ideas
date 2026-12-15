import "server-only";
import { del } from "@vercel/blob";

/**
 * The Blob read-write token. Vercel normally names it BLOB_READ_WRITE_TOKEN,
 * but when a second store is connected it adds a prefixed name instead
 * (e.g. DATE_JAR_PHOTOS_READ_WRITE_TOKEN), so accept any *_READ_WRITE_TOKEN.
 */
export function blobToken(): string | undefined {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  const key = Object.keys(process.env).find((k) => k.endsWith("_READ_WRITE_TOKEN") && process.env[k]?.startsWith("vercel_blob_rw_"));
  return key ? process.env[key] : undefined;
}

/**
 * True when a Blob store is connected. Newer stores authenticate with OIDC
 * (Vercel sets BLOB_STORE_ID and provides the OIDC token at runtime); older
 * ones use a read-write token. The Blob SDK picks up either automatically.
 */
export function blobConfigured(): boolean {
  return Boolean(process.env.BLOB_STORE_ID || blobToken());
}

/** Deletes blobs, ignoring failures (the DB row is the source of truth). */
export async function deleteBlobs(urls: string[]) {
  if (!urls.length || !blobConfigured()) return;
  const token = blobToken();
  try {
    await del(urls, token ? { token } : undefined);
  } catch (err) {
    console.error("blob delete failed", err);
  }
}

export function isBlobUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}
