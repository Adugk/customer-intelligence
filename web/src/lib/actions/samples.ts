"use server";

import { randomUUID } from "node:crypto";
import { deflateSync } from "node:zlib";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { q, tx, type QueryFn } from "../db";
import { buildSamples, deleteSamples, insertSamples, type SampleIds } from "../samples";
import { deleteFiles, putFile, storageReady } from "../storage";

const LOCK = "select pg_advisory_xact_lock(727274002)"; // two clicks at once must not add the samples twice

async function savedIds(run: QueryFn): Promise<SampleIds | null> {
  return ((await run("select value from app_setting where key = 'samples'"))[0]?.value as SampleIds) ?? null;
}

/** Adds made-up examples of every situation (lib/samples.ts). Does nothing if they are already there. */
export async function addSamples() {
  const user = await requireUser();
  const [cats, lists] = await Promise.all([
    q("select id, name from product_category where parent_id is null"),
    q("select list_key, code from list_option where list_key in ('sector','customer_type','purchase_method') and archived_at is null order by sort_order"),
  ]);
  const codes = (k: string, fallback: string) => {
    const l = lists.filter((r) => r.list_key === k).map((r) => r.code as string);
    return l.length ? l : [fallback];
  };
  const set = buildSamples({ categories: Object.fromEntries(cats.map((c) => [c.name, c.id])), sectors: codes("sector", "other"), customerTypes: codes("customer_type", "other"), methods: codes("purchase_method", "group") });
  const added = await tx(async (run) => {
    await run(LOCK);
    if (await savedIds(run)) return false;
    await insertSamples(run, set.rows);
    for (const [sql, params] of set.updates) await run(sql, params);
    await run("insert into app_setting (key, value) values ('samples', $1)", [JSON.stringify(set.ids)]);
    return true;
  });
  let error = "";
  if (added && storageReady()) {
    try {
      await Promise.all(set.photos.map((p) => addPhoto(p, user.id)));
    } catch (e) {
      console.error("sample photos failed", e);
      error = "&samples_error=" + encodeURIComponent("The samples were added, but their photos couldn't be saved. Check the Backblaze settings in Vercel.");
    }
  }
  revalidatePath("/", "layout");
  redirect(`/settings?samples=added${error}#samples`);
}

/** Removes every sample and whatever was added to a sample customer or supplier. Real records stay. */
export async function removeSamples() {
  await requireUser();
  const files = await tx(async (run) => {
    await run(LOCK);
    const ids = await savedIds(run);
    if (!ids) return [];
    const keys = await deleteSamples(run, ids);
    await run("delete from app_setting where key = 'samples'");
    return keys;
  });
  await deleteFiles(files).catch((e) => console.error("removing sample photo files failed", e));
  revalidatePath("/", "layout");
  redirect("/settings?samples=removed#samples");
}

async function addPhoto(p: { entity: string; id: string; caption: string; rgb: [number, number, number] }, userId: string) {
  const id = randomUUID();
  const key = `photos/${p.entity}/${id}.png`;
  const thumb = `photos/${p.entity}/${id}_t.png`;
  const full = drawing(800, 600, p.rgb);
  await putFile(key, full, "image/png");
  await putFile(thumb, drawing(300, 225, p.rgb), "image/png");
  await q(
    "insert into photo (id, entity_type, entity_id, storage_key, thumb_key, content_type, size_bytes, width, height, caption, created_by) values ($1,$2,$3,$4,$5,'image/png',$6,800,600,$7,$8)",
    [id, p.entity, p.id, key, thumb, full.length, p.caption, userId],
  );
}

/** A simple picture of a box on a coloured background, so no real photo is needed. */
function drawing(w: number, h: number, [r, g, b]: [number, number, number]): Uint8Array {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const box = u > 0.3 && u < 0.7 && v > 0.28 && v < 0.78;
      const tape = box && ((u > 0.47 && u < 0.53) || (v > 0.4 && v < 0.42));
      const c = tape ? [235, 220, 190] : box ? [196, 154, 108] : [r, g, b].map((n) => Math.round(n * (1.15 - 0.4 * v)));
      const i = y * (1 + w * 3) + 1 + x * 3;
      for (let k = 0; k < 3; k++) raw[i + k] = Math.min(255, c[k]);
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8); // 8 bits per channel, RGB
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

function crc32(buf: Buffer): number {
  let c = ~0;
  for (const x of buf) {
    c ^= x;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return ~c >>> 0;
}
