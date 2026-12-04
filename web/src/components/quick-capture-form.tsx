"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { findDuplicates, quickCapture } from "@/lib/actions/customers";
import { InterestChecks, ListChecks } from "@/components/list-fields";
import type { ListItem } from "@/lib/list-utils";
import { label, OPT } from "@/lib/options";
import { MoreFields } from "@/components/ui";

type Dup = { id: string; code: string; trading_name: string; reason: string };

function Opt({ list }: { list: readonly string[] }) {
  return (
    <>
      {list.map((o) => (
        <option key={o} value={o}>
          {label(o)}
        </option>
      ))}
    </>
  );
}

export function QuickCaptureForm({ categories, defaultFollowUp, sectors, customerTypes }: { categories: { id: string; name: string }[]; defaultFollowUp: string; sectors: ListItem[]; customerTypes: ListItem[] }) {
  const [state, action, pending] = useActionState(quickCapture, undefined);
  const [clientError, setClientError] = useState<string | null>(null);
  const [dups, setDups] = useState<Dup[]>([]);
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsMsg, setGpsMsg] = useState<string | null>(null);
  const [kind, setKind] = useState<"business" | "individual">("business");
  const individual = kind === "individual";
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function checkDups() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const n = nameRef.current?.value ?? "";
      const p = phoneRef.current?.value ?? "";
      if (n.trim().length < 3 && p.replace(/\D/g, "").length < 9) return setDups([]);
      setDups(await findDuplicates(n, p));
    }, 400);
  }
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function captureGps() {
    if (!navigator.geolocation) return setGpsMsg("Location is not available on this device.");
    setGpsMsg("Getting location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsMsg(`Saved (±${Math.round(pos.coords.accuracy)} m)`);
      },
      () => setGpsMsg("Could not get location. Check permission."),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const fd = new FormData(e.currentTarget);
    if (!String(fd.get("phone") ?? "").trim() && !String(fd.get("area") ?? "").trim() && !gps) {
      e.preventDefault();
      setClientError("Please add a phone number or a location, so you can find this customer again.");
      return;
    }
    setClientError(null);
  }

  const error = clientError ?? state?.error;

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4">
      {error && <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>}

      <section className="card space-y-3 p-4">
        <h2 className="text-sm font-semibold">Customer</h2>
        <input type="hidden" name="customer_kind" value={kind} />
        <div className="inline-flex rounded-lg border border-line p-1" role="radiogroup" aria-label="Customer type">
          {(["business", "individual"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`min-h-10 rounded-md px-4 text-sm font-medium ${kind === k ? "bg-brand text-brand-ink" : "text-muted"}`}>
              {k === "business" ? "A business" : "A person (personal use)"}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="lbl">{individual ? "Full name *" : "Name *"}</span>
          <input ref={nameRef} onChange={checkDups} name="trading_name" required maxLength={120} className="inp" placeholder={individual ? "e.g. Hanna Bekele" : "e.g. Selam Cosmetics — or 'Phone shop opposite Tana Market'"} />
        </label>
        {dups.length > 0 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950">
            <div className="font-medium text-amber-900 dark:text-amber-200">This customer may already exist:</div>
            <ul className="mt-1 space-y-1">
              {dups.map((d) => (
                <li key={d.id}>
                  <Link href={`/customers/${d.id}`} className="text-brand underline">
                    {d.trading_name} ({d.code})
                  </Link>{" "}
                  <span className="text-muted">— {d.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {!individual && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="lbl">Customer type *</span>
            <select name="customer_type" required className="inp" defaultValue="">
              <option value="" disabled>
                — Select —
              </option>
              {customerTypes
                .filter((t) => !t.archived && t.code !== "individual_consumer")
                .map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.label}
                    {t.description ? ` — ${t.description}` : ""}
                  </option>
                ))}
            </select>
          </label>
        </div>
        )}
        <MoreFields summary={individual ? "More about them (optional)" : "More about the business (optional)"}>
          <label className="block">
            <span className="lbl">How did we find them?</span>
            <select name="acquisition_source" className="inp" defaultValue="cold_visit">
              <Opt list={OPT.acquisitionSource} />
            </select>
          </label>
          {!individual && (
          <fieldset>
            <legend className="lbl">Business sector — tick all that fit</legend>
            <ListChecks name="sectors" list={sectors} />
          </fieldset>
          )}
          <fieldset>
            <legend className="lbl">Product interests</legend>
            <InterestChecks categories={categories} />
          </fieldset>
          {!individual && (
          <fieldset>
            <legend className="lbl">Is this customer a good fit?</legend>
            <div className="space-y-2 text-sm">
              {[
                ["rel_categories", "Sells products we can get for them"],
                ["rel_recurring", "Buys those products again and again"],
                ["rel_imported", "Products are imported or hard to find in Addis"],
                ["rel_stock", "Has a good amount of stock or many customers"],
              ].map(([n, t]) => (
                <label key={n} className="flex items-start gap-2">
                  <input type="checkbox" name={n} className="mt-0.5 h-5 w-5 accent-[var(--brand)]" /> {t}
                </label>
              ))}
            </div>
          </fieldset>
          )}
        </MoreFields>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-sm font-semibold">Where they are</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="lbl">Area</span>
            <input name="area" list="areas" className="inp" placeholder="e.g. Merkato" />
            <datalist id="areas">
              {OPT.areaSuggestions.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="lbl">Sub-city</span>
            <select name="sub_city" className="inp" defaultValue="">
              <option value="">— Select —</option>
              <Opt list={OPT.subCity} />
            </select>
          </label>
        </div>
        <MoreFields summary="Directions and map location (optional)" open={!!gps}>
          <label className="block">
            <span className="lbl">Directions</span>
            <input name="directions" className="inp" placeholder="Building, floor, shop number, landmark" />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={captureGps} className="btn-ghost">
              Use my location
            </button>
            {gpsMsg && <span className="text-sm text-muted">{gpsMsg}</span>}
          </div>
        </MoreFields>
        <input type="hidden" name="gps_lat" value={gps?.lat ?? ""} />
        <input type="hidden" name="gps_lng" value={gps?.lng ?? ""} />
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-sm font-semibold">{individual ? "Contact details" : "Person you spoke to"}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {!individual && (
          <label className="block">
            <span className="lbl">Name</span>
            <input name="contact_name" className="inp" placeholder="Name as known, e.g. Ato Dawit" />
          </label>
          )}
          <label className="block">
            <span className="lbl">Phone</span>
            <input ref={phoneRef} onChange={checkDups} name="phone" type="tel" inputMode="tel" className="inp" placeholder="09… or 07…" />
            <span className="hint flex items-center gap-2">
              <input type="checkbox" name="whatsapp_same" defaultChecked id="wa" /> <label htmlFor="wa">Same number on WhatsApp</label>
            </span>
          </label>
        </div>
        <MoreFields summary="More contact details (optional)">
        <div className="grid gap-3 sm:grid-cols-2">
          {!individual && (
          <label className="block">
            <span className="lbl">Role / title</span>
            <input name="job_title" className="inp" placeholder="e.g. Owner, Manager" />
          </label>
          )}
          <label className="block">
            <span className="lbl">Telegram</span>
            <input name="telegram" className="inp" placeholder="@username or phone number" />
          </label>
          {!individual && (
          <label className="block">
            <span className="lbl">Can they decide what to buy?</span>
            <select name="decision_role" className="inp" defaultValue="unknown">
              <option value="owner">Yes — they are the owner</option>
              <option value="purchasing_decision_maker">Yes — they decide purchases</option>
              <option value="influencer">No, but they advise</option>
              <option value="staff_user">No — staff only</option>
              <option value="unknown">Don&apos;t know yet</option>
            </select>
          </label>
          )}
          <label className="block">
            <span className="lbl">May we follow up?</span>
            <select name="contact_permission" className="inp" defaultValue="allowed_all">
              <Opt list={OPT.contactPermission} />
            </select>
          </label>
        </div>
        </MoreFields>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-sm font-semibold">Products they need</h2>
        <label className="block">
          <span className="lbl">One product per line</span>
          <textarea name="products" rows={3} className="inp" placeholder={"e.g. 25W USB-C chargers\nPhone cases for iPhone 15"} />
          <span className="hint">Each line is saved as a separate product. You can add details later.</span>
        </label>
        <MoreFields summary="Category and what they said (optional)">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="lbl">Category</span>
            <select name="category_id" className="inp" defaultValue="">
              <option value="">— Select —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-3 text-sm">
            <input type="checkbox" name="interested" className="h-5 w-5 accent-[var(--brand)]" />
            They said they would buy from a new supplier
          </label>
        </div>
        <label className="block">
          <span className="lbl">What did they say?</span>
          <textarea name="note" rows={2} className="inp" placeholder="Their words, briefly" />
        </label>
        </MoreFields>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-sm font-semibold">Next step</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="lbl">Follow up on</span>
            <input type="date" name="follow_up_date" defaultValue={defaultFollowUp} className="inp" />
          </label>
          <label className="block">
            <span className="lbl">How</span>
            <select name="follow_up_action" className="inp" defaultValue="call">
              <Opt list={OPT.followUpAction} />
            </select>
          </label>
        </div>
        <MoreFields summary="How you talked today, and what the follow-up is for (optional)">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="lbl">Today you talked by</span>
            <select name="channel" className="inp" defaultValue="visit">
              <Opt list={OPT.interactionChannel} />
            </select>
          </label>
          <label className="block">
            <span className="lbl">Follow-up is for</span>
            <input name="follow_up_purpose" className="inp" placeholder="e.g. Ask about monthly quantities" />
          </label>
        </div>
        </MoreFields>
      </section>

      <div className="sticky bottom-16 z-10 -mx-4 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur nav:static nav:mx-0 nav:border-0 nav:bg-transparent nav:p-0">
        <button className="btn-primary w-full sm:w-auto" disabled={pending}>
          {pending ? "Saving…" : "Save customer"}
        </button>
      </div>
    </form>
  );
}
