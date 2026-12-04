// Owner-editable lists (table list_option): customer types, sectors, and later purchase methods,
// payment methods and provider types. Stored codes never change; renaming only changes the label.
import { cache } from "react";
import { q, type QueryFn } from "./db";
import { slugify, type ListItem } from "./list-utils";

export * from "./list-utils";

export const LIST_KEYS = {
  customer_type: { title: "Customer types", help: "Groups customers by how they buy, e.g. a person buying for themselves or a shop buying to resell." },
  sector: { title: "Business sectors", help: "What kind of goods a customer or supplier deals in. A customer can have several." },
  purchase_method: { title: "Buying methods", help: "How we buy for one request, quote or order. Chosen each time — the same customer can use different methods for different products." },
} as const;
export type ListKey = keyof typeof LIST_KEYS;


/** Every option of one list (archived ones last), cached for the current request. */
export const getList = cache(async (key: ListKey): Promise<ListItem[]> => {
  const rows = await q(
    "select code, label, description, archived_at is not null as archived from list_option where list_key = $1 order by archived_at is not null, sort_order, label",
    [key],
  );
  return rows.map((r) => ({ code: r.code, label: r.label, description: r.description, archived: !!r.archived }));
});

/**
 * Adds a new option typed by the user ("Other — type it") and returns its code.
 * If an option with the same label already exists (even archived), that one is reused and un-archived.
 */
export async function addOption(key: ListKey, labelText: string, run: QueryFn = q): Promise<string> {
  const text = labelText.trim().replace(/\s+/g, " ").slice(0, 80);
  const same = (await run("select code from list_option where list_key = $1 and lower(label) = lower($2)", [key, text]))[0];
  if (same) {
    await run("update list_option set archived_at = null where list_key = $1 and code = $2", [key, same.code]);
    return same.code;
  }
  const base = slugify(text);
  let code = base;
  for (let i = 2; (await run("select 1 from list_option where list_key = $1 and code = $2", [key, code])).length; i++) code = `${base}_${i}`;
  const next = (await run("select coalesce(max(sort_order), 0) + 1 as n from list_option where list_key = $1 and code <> 'other'", [key]))[0].n;
  await run("insert into list_option (list_key, code, label, sort_order) values ($1,$2,$3,$4)", [key, code, text, next]);
  // Keep "Other" at the end.
  await run("update list_option set sort_order = $2 + 1 where list_key = $1 and code = 'other'", [key, next]);
  return code;
}

/** Reads checked codes (must exist in the list) plus an optional typed "other" entry from a form. */
export async function readMulti(fd: FormData, name: string, key: ListKey, run: QueryFn = q): Promise<string> {
  const list = await run("select code from list_option where list_key = $1", [key]);
  const valid = new Set(list.map((r) => r.code as string));
  const vals = fd.getAll(name).filter((v): v is string => typeof v === "string" && valid.has(v));
  const typed = fd.get(`${name}_new`);
  if (typeof typed === "string" && typed.trim()) {
    for (const part of typed.split(",").map((t) => t.trim()).filter(Boolean).slice(0, 5)) vals.push(await addOption(key, part, run));
  }
  return JSON.stringify([...new Set(vals.filter((v) => v !== "other" || !typed))]);
}

/** Reads one code from a select, or a typed new option when "other" + text is given. */
export async function readOne(fd: FormData, name: string, key: ListKey, run: QueryFn = q): Promise<string | null> {
  const v = fd.get(name);
  const typed = fd.get(`${name}_new`);
  if (typeof typed === "string" && typed.trim() && (v === "other" || v === "" || v == null)) return addOption(key, typed, run);
  if (typeof v !== "string" || !v) return null;
  const ok = await run("select 1 from list_option where list_key = $1 and code = $2", [key, v]);
  return ok.length ? v : null;
}
