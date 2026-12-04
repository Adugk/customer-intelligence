// Pure helpers for owner-editable lists — safe to use in client components.

export type ListItem = { code: string; label: string; description: string | null; archived: boolean };

/** Options to offer in a form: active ones, plus any archived ones the record already uses. */
export function choosable(list: ListItem[], current?: unknown): ListItem[] {
  const keep = new Set(Array.isArray(current) ? (current as string[]) : current ? [String(current)] : []);
  return list.filter((o) => !o.archived || keep.has(o.code));
}

export function labelsOf(list: ListItem[]): Record<string, string> {
  return Object.fromEntries(list.map((o) => [o.code, o.label]));
}

export function codesOf(list: ListItem[]): string[] {
  return list.map((o) => o.code);
}

export function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "item"
  );
}

