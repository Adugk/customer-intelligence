// File storage for photos.
// - Online: any S3-compatible storage (set up for Backblaze B2). Needs these settings in Vercel:
//     STORAGE_S3_ENDPOINT   e.g. https://s3.us-west-004.backblazeb2.com
//     STORAGE_S3_REGION     e.g. us-west-004
//     STORAGE_S3_BUCKET     the private bucket's name
//     STORAGE_S3_KEY_ID     the application key's keyID
//     STORAGE_S3_SECRET     the application key itself
// - Without them (local development): files go to a folder next to the local database.
// Switching to Cloudflare R2, MinIO on your own server, etc. only means changing these settings.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectsCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const env = (k: string) => process.env[k]?.trim() || undefined;

function s3Config() {
  const endpoint = env("STORAGE_S3_ENDPOINT");
  const bucket = env("STORAGE_S3_BUCKET");
  const accessKeyId = env("STORAGE_S3_KEY_ID");
  const secretAccessKey = env("STORAGE_S3_SECRET");
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return { endpoint, bucket, accessKeyId, secretAccessKey, region: env("STORAGE_S3_REGION") ?? "us-east-1" };
}

let client: S3Client | null = null;
function s3() {
  const c = s3Config()!;
  client ??= new S3Client({
    endpoint: c.endpoint,
    region: c.region,
    credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
    // Backblaze B2 doesn't accept the newer automatic checksum headers.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return client;
}

/** True when photos go to online storage; false when they go to the local folder. */
export function usingOnlineStorage(): boolean {
  return s3Config() !== null;
}

/** Can photos be saved at all here? Online storage, or local development (never a server without storage settings). */
export function storageReady(): boolean {
  return usingOnlineStorage() || !process.env.DATABASE_URL;
}

const localDir = () => path.join(process.env.PGLITE_DIR ? path.dirname(process.env.PGLITE_DIR) : path.join(process.cwd(), ".data"), "uploads");
const localPath = (key: string) => {
  const p = path.join(localDir(), key);
  if (!p.startsWith(localDir())) throw new Error("Bad file name");
  return p;
};

export async function putFile(key: string, body: Uint8Array, contentType: string) {
  if (usingOnlineStorage()) {
    await s3().send(new PutObjectCommand({ Bucket: s3Config()!.bucket, Key: key, Body: body, ContentType: contentType }));
    return;
  }
  const p = localPath(key);
  await mkdir(path.dirname(p), { recursive: true });
  await writeFile(p, body);
}

/** Online: a link valid for 10 minutes. Local: null (the file is read with readLocalFile). */
export async function fileUrl(key: string): Promise<string | null> {
  if (!usingOnlineStorage()) return null;
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: s3Config()!.bucket, Key: key }), { expiresIn: 600 });
}

export async function readLocalFile(key: string): Promise<Uint8Array> {
  return readFile(localPath(key));
}

export async function deleteFiles(keys: string[]) {
  const list = keys.filter(Boolean);
  if (!list.length) return;
  if (usingOnlineStorage()) {
    for (let i = 0; i < list.length; i += 1000)
      await s3().send(new DeleteObjectsCommand({ Bucket: s3Config()!.bucket, Delete: { Objects: list.slice(i, i + 1000).map((Key) => ({ Key })) } }));
    return;
  }
  for (const k of list) await rm(localPath(k), { force: true });
}

/** Deletes every stored photo (used by "Start fresh"). */
export async function deleteAllPhotos() {
  if (!usingOnlineStorage()) {
    await rm(path.join(localDir(), "photos"), { recursive: true, force: true });
    return;
  }
  let token: string | undefined;
  do {
    const r = await s3().send(new ListObjectsV2Command({ Bucket: s3Config()!.bucket, Prefix: "photos/", ContinuationToken: token }));
    await deleteFiles((r.Contents ?? []).map((o) => o.Key!).filter(Boolean));
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);
}
