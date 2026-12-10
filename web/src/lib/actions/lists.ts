"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "../auth";
import { q, reloadCustomOptions, tx } from "../db";
import { str, uuid } from "../forms";
import { addOption, LIST_KEYS, slugify, type ListKey } from "../lists";
import { EDITABLE_OPT, isBuiltIn, manageChoices, usesTextCodes, type EditableKey } from "../options";

const PATH = "/settings/lists";

function go(error?: string, anchor?: string): never {
  revalidatePath(PATH);
  const params = new URLSearchParams();
  if (error) params.set("error", error);
  if (anchor?.startsWith("opt-")) params.set("open", anchor.slice(4));
  const qs = params.toString();
  redirect(`${PATH}${qs ? `?${qs}` : ""}${anchor ? `#${anchor}` : ""}`);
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

// ---------- other dropdown choices (lib/options.ts EDITABLE_OPT) ----------

function optKeyOf(fd: FormData): EditableKey {
  const k = str(fd, "opt_key");
  if (!k || !(k in EDITABLE_OPT)) go("Unknown list.");
  return k as EditableKey;
}

async function insertChoice(key: EditableKey, text: string): Promise<{ code: string; label: string }> {
  const existing = manageChoices(key).find((c) => c.label.toLowerCase() === text.toLowerCase());
  if (existing) {
    if (existing.hidden) await q("update list_option set archived_at = null where list_key = $1 and code = $2", [`opt.${key}`, existing.code]);
    return { code: existing.code, label: existing.label };
  }
  const base = usesTextCodes(key) ? text.slice(0, 50) : `c_${slugify(text) || "choice"}`.slice(0, 50);
  let code = base;
  for (let i = 2; (await q("select 1 from list_option where list_key = $1 and code = $2", [`opt.${key}`, code])).length || isBuiltIn(key, code); i++) code = usesTextCodes(key) ? `${base} ${i}` : `${base}_${i}`;
  const n = (await q("select coalesce(max(sort_order), 0) + 1 as n from list_option where list_key = $1", [`opt.${key}`]))[0].n;
  await q("insert into list_option (list_key, code, label, sort_order) values ($1,$2,$3,$4)", [`opt.${key}`, code, text, n]);
  return { code, label: text };
}

/** Called from "+ Add" inside a form: adds a choice and returns it so the form can select it straight away. */
export async function addChoiceInline(key: string, labelText: string): Promise<{ code: string; label: string } | { error: string }> {
  await requireUser();
  if (!(key in EDITABLE_OPT)) return { error: "This list can't be changed." };
  const text = labelText.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!text) return { error: "Please type a name." };
  const added = await insertChoice(key as EditableKey, text);
  await reloadCustomOptions();
  revalidatePath("/", "layout");
  return added;
}

export async function addOptChoice(fd: FormData) {
  await requireUser();
  const key = optKeyOf(fd);
  const text = str(fd, "label", 80);
  if (!text) go("Please type a name.", `opt-${key}`);
  if (manageChoices(key).some((c) => !c.hidden && c.label.toLowerCase() === text!.toLowerCase())) go(`"${text}" is already in the list.`, `opt-${key}`);
  await insertChoice(key, text!);
  await reloadCustomOptions();
  revalidatePath("/", "layout");
  go(undefined, `opt-${key}`);
}

export async function renameOptChoice(fd: FormData) {
  await requireUser();
  const key = optKeyOf(fd);
  const code = str(fd, "code", 60);
  const text = str(fd, "label", 80);
  if (!code || !text || !manageChoices(key).some((c) => c.code === code)) go("Please type a name.", `opt-${key}`);
  if (manageChoices(key).some((c) => c.code !== code && c.label.toLowerCase() === text!.toLowerCase())) go(`"${text}" is already in the list.`, `opt-${key}`);
  await q(
    `insert into list_option (list_key, code, label) values ($1,$2,$3)
     on conflict (list_key, code) do update set label = excluded.label`,
    [`opt.${key}`, code, text],
  );
  await reloadCustomOptions();
  revalidatePath("/", "layout");
  go(undefined, `opt-${key}`);
}

export async function toggleOptChoice(fd: FormData) {
  await requireUser();
  const key = optKeyOf(fd);
  const code = str(fd, "code", 60);
  const item = manageChoices(key).find((c) => c.code === code);
  if (!item) go("That choice no longer exists.", `opt-${key}`);
  if (manageChoices(key).filter((c) => !c.hidden).length <= 1 && !item!.hidden) go("A list needs at least one choice.", `opt-${key}`);
  await q(
    `insert into list_option (list_key, code, label, archived_at) values ($1,$2,$3, now())
     on conflict (list_key, code) do update set archived_at = case when list_option.archived_at is null then now() else null end`,
    [`opt.${key}`, code, item!.label],
  );
  await reloadCustomOptions();
  revalidatePath("/", "layout");
  go(undefined, `opt-${key}`);
}
