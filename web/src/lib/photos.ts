// Which records can have photos, and how to read them.
import { q } from "./db";
import { isUuid } from "./forms";

/** Record type → its table. Photos can only be attached to these. */
export const PHOTO_ENTITIES = {
  sourcing_request: "sourcing_request",
  product: "product",
  business: "business",
  supplier: "supplier",
  customer_order: "customer_order",
  purchase_order: "purchase_order",
  sourcing_case: "sourcing_case",
} as const;
export type PhotoEntity = keyof typeof PHOTO_ENTITIES;

export function isPhotoEntity(v: unknown): v is PhotoEntity {
  return typeof v === "string" && v in PHOTO_ENTITIES;
}

export async function recordExists(entity: PhotoEntity, id: string): Promise<boolean> {
  if (!isUuid(id)) return false;
  return (await q(`select 1 from ${PHOTO_ENTITIES[entity]} where id = $1`, [id])).length > 0;
}

export type Photo = { id: string; caption: string | null; created_at: string; width: number | null; height: number | null };

export async function photosOf(entity: PhotoEntity, id: string): Promise<Photo[]> {
  return (await q("select id, caption, created_at, width, height from photo where entity_type = $1 and entity_id = $2 order by created_at", [entity, id])) as Photo[];
}

/** Photos for many records at once (e.g. every product on a list), keyed by record id. */
export async function photosFor(entity: PhotoEntity, ids: string[]): Promise<Record<string, Photo[]>> {
  const out: Record<string, Photo[]> = {};
  if (!ids.length) return out;
  const rows = await q("select id, entity_id, caption, created_at, width, height from photo where entity_type = $1 and entity_id = any($2::uuid[]) order by created_at", [entity, ids]);
  for (const r of rows) (out[r.entity_id] ??= []).push(r as Photo);
  return out;
}
