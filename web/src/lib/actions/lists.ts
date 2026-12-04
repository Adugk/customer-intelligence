"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { q, tx } from "../db";
import { str, uuid } from "../forms";
import { addOption, LIST_KEYS, type ListKey } from "../lists";

const PATH = "/settings/lists";

function go(error?: string, anchor?: string): never {
  revalidatePath(PATH);
  redirect(`${PATH}${error ? `?error=${encodeURIComponent(error)}` : ""}${anchor ? `#${anchor}` : ""}`);
}

function keyOf(fd: FormData): ListKey {
  const k = str(fd, "list_key");
  if (!k || !(k in LIST_KEYS)) go("Unknown list.");
  return k as ListKey;
}

export async function addListOption(fd: FormData) {
  await requireUser();
  const key = keyOf(fd);
  const text = str(fd, "label", 80);
  if (!text) go("Please type a name.", key);
  const same = await q("select 1 from list_option where list_key = $1 and lower(label) = lower($2) and archived_at is null", [key, text]);
  if (same.length) go(`"${text}" is already in the list.`, key);
  await addOption(key, text!);
  go(undefined, key);
}

export async function renameListOption(fd: FormData) {
  await requireUser();
  const key = keyOf(fd);
  const code = str(fd, "code", 60);
  const text = str(fd, "label", 80);
  if (!code || !text) go("Please type a name.", key);
  const clash = await q("select 1 from list_option where list_key = $1 and lower(label) = lower($2) and code <> $3", [key, text, code]);
  if (clash.length) go(`"${text}" is already in the list.`, key);
  await q("update list_option set label = $3, description = $4 where list_key = $1 and code = $2", [key, code, text, str(fd, "description", 200)]);
  go(undefined, key);
}

export async function toggleListOption(fd: FormData) {
  await requireUser();
  const key = keyOf(fd);
  const code = str(fd, "code", 60);
  if (code === "other") go("“Other” is always kept.", key);
  await q("update list_option set archived_at = case when archived_at is null then now() else null end where list_key = $1 and code = $2", [key, code]);
  go(undefined, key);
}

export async function moveListOption(fd: FormData) {
  await requireUser();
  const key = keyOf(fd);
  const code = str(fd, "code", 60);
  const dir = str(fd, "dir") === "up" ? -1 : 1;
  await tx(async (run) => {
    const rows = await run("select code from list_option where list_key = $1 and archived_at is null order by sort_order, label", [key]);
    const i = rows.findIndex((r) => r.code === code);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
    for (let n = 0; n < rows.length; n++) await run("update list_option set sort_order = $3 where list_key = $1 and code = $2", [key, rows[n].code, n]);
  });
  go(undefined, key);
}

// ---------- product categories (used for products, product needs and customer interests) ----------

export async function addCategory(fd: FormData) {
  await requireUser();
  const name = str(fd, "name", 80);
  const parent = uuid(fd, "parent_id");
  if (!name) go("Please type a category name.", "categories");
  const clash = await q("select 1 from product_category where lower(name) = lower($1) and parent_id is not distinct from $2", [name, parent]);
  if (clash.length) go(`"${name}" already exists there.`, "categories");
  const n = (await q("select coalesce(max(sort_order), 0) + 1 as n from product_category where parent_id is not distinct from $1 and name <> 'Other'", [parent]))[0].n;
  await q("insert into product_category (name, parent_id, sort_order) values ($1,$2,$3)", [name, parent, n]);
  go(undefined, "categories");
}

export async function renameCategory(fd: FormData) {
  await requireUser();
  const id = uuid(fd, "id");
  const name = str(fd, "name", 80);
  if (!id || !name) go("Please type a category name.", "categories");
  const row = (await q("select parent_id from product_category where id = $1", [id]))[0];
  const clash = await q("select 1 from product_category where lower(name) = lower($1) and parent_id is not distinct from $2 and id <> $3", [name, row?.parent_id ?? null, id]);
  if (clash.length) go(`"${name}" already exists there.`, "categories");
  await q("update product_category set name = $2 where id = $1", [id, name]);
  go(undefined, "categories");
}

/** Moves everything that uses one category to another, then removes the old one. Nothing is lost. */
export async function mergeCategory(fd: FormData) {
  await requireUser();
  const from = uuid(fd, "id");
  const into = uuid(fd, "into_id");
  if (!from || !into || from === into) go("Choose a different category to move everything into.", "categories");
  const target = (await q("select parent_id from product_category where id = $1", [into]))[0];
  if (!target) go("That category no longer exists.", "categories");
  if (target.parent_id === from) go("You can't move a category into one of its own sub-categories.", "categories");
  await tx(async (run) => {
    const kids = await run("select id from product_category where parent_id = $1", [from]);
    for (const k of kids) await run("update product_category set parent_id = $2 where id = $1", [k.id, into]);
    await run("update product set category_id = $2 where category_id = $1", [from, into]);
    await run("update product_requirement set category_id = $2 where category_id = $1", [from, into]);
    await run(
      `insert into business_interest (business_id, category_id) select business_id, $2 from business_interest where category_id = $1
       on conflict do nothing`,
      [from, into],
    );
    await run("delete from business_interest where category_id = $1", [from]);
    await run("delete from product_category where id = $1", [from]);
  });
  go(undefined, "categories");
}
