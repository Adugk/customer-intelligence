// Upload a photo. The browser has already shrunk it (a full-size version and a small thumbnail).
import { randomUUID } from "node:crypto";
import { getUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { isPhotoEntity, recordExists } from "@/lib/photos";
import { putFile, storageReady } from "@/lib/storage";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_FULL = 4 * 1024 * 1024;
const MAX_THUMB = 600 * 1024;

function bad(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return bad("Please sign in again.", 401);
  if (!storageReady()) return bad("Photo storage isn't set up yet. Add the Backblaze settings in Vercel first.", 503);
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return bad("The photo didn't arrive. Try again.");
  }
  const entity = fd.get("entity_type");
  const entityId = String(fd.get("entity_id") ?? "");
  if (!isPhotoEntity(entity) || !(await recordExists(entity, entityId))) return bad("That record no longer exists.");
  const full = fd.get("file");
  const thumb = fd.get("thumb");
  if (!(full instanceof File) || !TYPES[full.type]) return bad("Please choose a photo (JPG, PNG or WebP).");
  if (full.size > MAX_FULL) return bad("That photo is too big. Try a smaller one.");
  if (thumb instanceof File && (!TYPES[thumb.type] || thumb.size > MAX_THUMB)) return bad("The small preview was not valid.");
  const caption = String(fd.get("caption") ?? "").trim().slice(0, 200) || null;
  const width = Number(fd.get("width")) || null;
  const height = Number(fd.get("height")) || null;

  const id = randomUUID();
  const key = `photos/${entity}/${id}.${TYPES[full.type]}`;
  const thumbKey = thumb instanceof File ? `photos/${entity}/${id}_t.${TYPES[thumb.type]}` : null;
  try {
    await putFile(key, new Uint8Array(await full.arrayBuffer()), full.type);
    if (thumbKey && thumb instanceof File) await putFile(thumbKey, new Uint8Array(await thumb.arrayBuffer()), thumb.type);
  } catch (e) {
    console.error("photo upload failed", e);
    return bad("Couldn't save the photo to storage. Check the Backblaze settings, then try again.", 502);
  }
  await q(
    `insert into photo (id, entity_type, entity_id, storage_key, thumb_key, content_type, size_bytes, width, height, caption, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id, entity, entityId, key, thumbKey, full.type, full.size, width, height, caption, user.id],
  );
  return Response.json({ id });
}
