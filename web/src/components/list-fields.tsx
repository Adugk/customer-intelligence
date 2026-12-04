// Form fields for owner-editable lists (lib/lists.ts). Each one lets the user type a new entry
// instead of forcing an unrelated choice; the new entry is added to the list for next time.
import { choosable, type ListItem } from "@/lib/list-utils";

export function ListChecks({ name, list, values, newPlaceholder = "Not listed? Type it (separate with commas)" }: { name: string; list: ListItem[]; values?: unknown; newPlaceholder?: string }) {
  const set = new Set(Array.isArray(values) ? (values as string[]) : []);
  const opts = choosable(list, values).filter((o) => o.code !== "other");
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => (
          <label key={o.code} title={o.description ?? undefined} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:checked]:text-brand">
            <input type="checkbox" name={name} value={o.code} defaultChecked={set.has(o.code)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
      <input className="inp" name={`${name}_new`} placeholder={newPlaceholder} maxLength={200} />
    </div>
  );
}

export function ListSelect({ name, list, value, required, blank = "— Select —" }: { name: string; list: ListItem[]; value?: unknown; required?: boolean; blank?: string }) {
  const opts = choosable(list, value);
  return (
    <div className="space-y-2">
      <select className="inp" name={name} defaultValue={value == null ? "" : String(value)} required={required}>
        <option value="">{blank}</option>
        {opts.map((o) => (
          <option key={o.code} value={o.code}>
            {o.label}
            {o.description ? ` — ${o.description}` : ""}
          </option>
        ))}
      </select>
      <input className="inp" name={`${name}_new`} placeholder="Other? Type it here" maxLength={80} />
    </div>
  );
}

/** Product-category interest chips (top-level categories). */
export function InterestChecks({ categories, values }: { categories: { id: string; name: string }[]; values?: string[] }) {
  const set = new Set(values ?? []);
  return (
    <div className="flex flex-wrap gap-2">
      {categories.map((c) => (
        <label key={c.id} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:checked]:text-brand">
          <input type="checkbox" name="interests" value={c.id} defaultChecked={set.has(c.id)} className="sr-only" />
          {c.name}
        </label>
      ))}
    </div>
  );
}
