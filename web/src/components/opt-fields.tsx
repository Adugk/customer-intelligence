"use client";
// Dropdowns and tick-boxes for owner-editable choices. Each has "+ Add a new choice" (saved to the list
// straight away and selected) and a link to edit the whole list in Settings, opened in a new tab so
// nothing typed in the form is lost.

import { useState, useTransition } from "react";
import { addChoiceInline } from "@/lib/actions/lists";

type Choice = { code: string; label: string };
const ADD = "__add__";

function useAdder(listKey: string, onAdded: (c: Choice) => void) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const add = () =>
    start(async () => {
      const r = await addChoiceInline(listKey, text);
      if ("error" in r) setError(r.error);
      else {
        setError(null);
        setText("");
        onAdded(r);
      }
    });
  return { text, setText, error, pending, add };
}

function AddBox({ adder, onCancel, placeholder }: { adder: ReturnType<typeof useAdder>; onCancel?: () => void; placeholder: string }) {
  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <input
          className="inp"
          value={adder.text}
          onChange={(e) => adder.setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (adder.text.trim()) adder.add();
            }
          }}
          placeholder={placeholder}
          maxLength={80}
          aria-label={placeholder}
          autoFocus
        />
        <button type="button" className="btn-primary shrink-0" disabled={adder.pending || !adder.text.trim()} onClick={adder.add}>
          {adder.pending ? "Adding…" : "Add"}
        </button>
        {onCancel && (
          <button type="button" className="btn-ghost shrink-0" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      {adder.error && <p className="text-xs text-red-600">{adder.error}</p>}
    </div>
  );
}

function ManageLink({ listKey }: { listKey: string }) {
  return (
    <a href={`/settings/lists?open=${listKey}#opt-${listKey}`} target="_blank" rel="noopener" className="text-xs text-brand">
      Edit this list
    </a>
  );
}

export function OptSelect({
  name,
  listKey,
  choices,
  defaultValue,
  blank = "— Select —",
  required,
  ariaLabel,
}: {
  name: string;
  listKey: string;
  choices: Choice[];
  defaultValue?: string;
  blank?: string | false;
  required?: boolean;
  ariaLabel?: string;
}) {
  const [items, setItems] = useState(choices);
  const [value, setValue] = useState(defaultValue ?? "");
  const [adding, setAdding] = useState(false);
  const adder = useAdder(listKey, (c) => {
    setItems((xs) => (xs.some((x) => x.code === c.code) ? xs : [...xs, c]));
    setValue(c.code);
    setAdding(false);
  });
  return (
    <div className="space-y-1">
      <select
        className="inp"
        name={name}
        value={value}
        required={required}
        aria-label={ariaLabel}
        onChange={(e) => {
          if (e.target.value === ADD) setAdding(true);
          else setValue(e.target.value);
        }}
      >
        {blank !== false && <option value="">{blank}</option>}
        {items.map((o) => (
          <option key={o.code} value={o.code}>
            {o.label}
          </option>
        ))}
        <option value={ADD}>+ Add a new choice…</option>
      </select>
      {adding ? <AddBox adder={adder} onCancel={() => setAdding(false)} placeholder="Type the new choice" /> : <ManageLink listKey={listKey} />}
    </div>
  );
}

export function OptChecks({ name, listKey, choices, values }: { name: string; listKey: string; choices: Choice[]; values?: string[] }) {
  const [items, setItems] = useState(choices);
  const [checked, setChecked] = useState(() => new Set(values ?? []));
  const [adding, setAdding] = useState(false);
  const adder = useAdder(listKey, (c) => {
    setItems((xs) => (xs.some((x) => x.code === c.code) ? xs : [...xs, c]));
    setChecked((s) => new Set(s).add(c.code));
    setAdding(false);
  });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {items.map((o) => (
          <label
            key={o.code}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:checked]:text-brand"
          >
            <input
              type="checkbox"
              name={name}
              value={o.code}
              checked={checked.has(o.code)}
              onChange={(e) =>
                setChecked((s) => {
                  const n = new Set(s);
                  if (e.target.checked) n.add(o.code);
                  else n.delete(o.code);
                  return n;
                })
              }
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-10 items-center rounded-full border border-dashed border-line px-3 text-sm text-brand">
            + Add
          </button>
        )}
      </div>
      {adding ? <AddBox adder={adder} onCancel={() => setAdding(false)} placeholder="Type the new choice" /> : <ManageLink listKey={listKey} />}
    </div>
  );
}
