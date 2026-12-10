import Link from "next/link";
import { InterestChecks, ListChecks, ListSelect } from "@/components/list-fields";
import { Card, Chip, Empty, ErrorNote, Field, PageHeader, Select, Tabs, Text } from "@/components/ui";
import { DateInput } from "@/components/ui";
import { addProspect } from "@/lib/actions/customers";
import { q } from "@/lib/db";
import { isUuid } from "@/lib/forms";
import { addDays, displayPhone, fmtDate, todayISO } from "@/lib/format";
import { codesOf, getList, labelsOf } from "@/lib/lists";
import { isOneOf, label, OPT, visibleChoices } from "@/lib/options";

const VIEWS = {
  approach: { label: "To approach", stages: ["prospect"], help: "Not contacted yet." },
  contacted: { label: "Contacted", stages: ["contacted"], help: "We've talked, but don't know their needs yet." },
  learning: { label: "Learning their needs", stages: ["in_discovery"], help: "We're finding out what they buy." },
  all: { label: "All prospects", stages: ["prospect", "contacted", "in_discovery"], help: "" },
} as const;
type View = keyof typeof VIEWS;

export default async function ProspectsPage({ searchParams }: PageProps<"/prospects">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const view: View = (Object.keys(VIEWS) as View[]).includes(get("view") as View) ? (get("view") as View) : "approach";
  const sector = get("sector");
  const ctype = get("ctype");
  const interest = get("interest");
  const source = get("source");
  const subCity = get("sub_city");

  const [sectorList, typeList, categories, counts] = await Promise.all([
    getList("sector"),
    getList("customer_type"),
    q("select id, name from product_category where parent_id is null order by sort_order, name"),
    q("select relationship_stage as stage, count(*)::int as n from business where archived_at is null and relationship_stage in ('prospect','contacted','in_discovery') group by relationship_stage"),
  ]);
  const sectorLabels = labelsOf(sectorList);
  const typeLabels = labelsOf(typeList);
  const n = Object.fromEntries(counts.map((c) => [c.stage, c.n]));

  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  const where = ["b.archived_at is null", `b.relationship_stage = any(${p(VIEWS[view].stages)}::text[])`];
  if (codesOf(sectorList).includes(sector)) where.push(`b.sectors ? ${p(sector)}`);
  if (codesOf(typeList).includes(ctype)) where.push(`b.customer_type = ${p(ctype)}`);
  if (isOneOf(OPT.acquisitionSource, source)) where.push(`b.acquisition_source = ${p(source)}`);
  if (isOneOf(OPT.subCity, subCity)) where.push(`exists (select 1 from branch br where br.business_id = b.id and br.sub_city = ${p(subCity)})`);
  if (isUuid(interest)) where.push(`exists (select 1 from business_interest bi where bi.business_id = b.id and bi.category_id = ${p(interest)})`);

  const rows = await q(
    `select b.id, b.code, b.trading_name, b.customer_type, b.customer_kind, b.sectors, b.acquisition_source, b.relationship_stage, b.notes,
       (select concat_ws(', ', br.area, br.sub_city) from branch br where br.business_id = b.id order by br.is_main desc limit 1) as location,
       (select c.phone_primary from contact c where c.business_id = b.id order by c.is_primary desc, c.created_at limit 1) as phone,
       (select string_agg(pc.name, ', ' order by pc.sort_order) from business_interest bi join product_category pc on pc.id = bi.category_id where bi.business_id = b.id) as interests,
       (select min(f.due_date) from follow_up f where f.business_id = b.id and f.status = 'open') as next_follow_up
     from business b where ${where.join(" and ")}
     order by (select min(f.due_date) from follow_up f where f.business_id = b.id and f.status = 'open') nulls last, b.created_at desc limit 300`,
    params,
  );
  const today = todayISO();
  const filtered = [sector, ctype, interest, source, subCity].some(Boolean);
  const qs = (v: View) => `/prospects?view=${v}`;

  return (
    <>
      <PageHeader
        title="Prospects"
        subtitle="Businesses and people you want to win as customers. They stay here until you know what they need. Then they move to your main customer list."
        actions={
          <Link href="/customers" className="btn-ghost">
            All customers
          </Link>
        }
      />
      <ErrorNote message={get("error") || null} />
      {get("added") && (
        <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Added. <Link href={`/customers/${get("added")}`} className="underline">Open their page</Link>
        </p>
      )}

      <Card title="Add someone to approach" className="mb-4">
        <details open={!!get("add")}>
          <summary className="cursor-pointer text-sm text-brand">+ Add a prospect (no conversation yet)</summary>
          <form action={addProspect} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name *">
                <Text name="trading_name" required placeholder="e.g. Shop name, or 'Perfume shop next to Bambis'" />
              </Field>
              <Field label="This is">
                <Select name="customer_kind" options={OPT.customerKind} defaultValue="business" blank={false} labels={{ business: "A business", individual: "A person (personal use)" }} />
              </Field>
              <Field label="Customer type (your best guess)">
                <ListSelect name="customer_type" list={typeList} />
              </Field>
              <Field label="How did we find them?">
                <Select name="acquisition_source" options={OPT.acquisitionSource} />
              </Field>
              <Field label="Contact person">
                <Text name="contact_name" />
              </Field>
              <Field label="Phone">
                <Text name="phone" type="tel" inputMode="tel" />
              </Field>
              <Field label="Area">
                <Text name="area" list="areas" placeholder="e.g. Merkato" />
              </Field>
              <Field label="Sub-city">
                <Select name="sub_city" options={OPT.subCity} />
              </Field>
            </div>
            <datalist id="areas">
              {visibleChoices("areaSuggestions").map((a) => <option key={a.code} value={a.label} />)}
            </datalist>
            <Field label="Business sector">
              <ListChecks name="sectors" list={sectorList} />
            </Field>
            <Field label="Products they might want">
              <InterestChecks categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
            </Field>
            <Field label="Why approach them? (notes)">
              <Text name="notes" placeholder="e.g. Busy shop, sells imported perfumes, owner usually there mornings" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="First contact on">
                <DateInput name="follow_up_date" defaultValue={addDays(today, 3)} />
              </Field>
              <Field label="How">
                <Select name="follow_up_action" options={OPT.followUpAction} defaultValue="visit" blank={false} />
              </Field>
              <Field label="Plan">
                <Text name="follow_up_purpose" placeholder="First contact — introduce our service" />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="confirm_new" /> It&apos;s a different customer (only tick if the app warned about a possible duplicate)
            </label>
            <button className="btn-primary">Save prospect</button>
          </form>
        </details>
      </Card>

      <Tabs
        current={view}
        tabs={(Object.keys(VIEWS) as View[]).map((v) => ({
          key: v,
          label: VIEWS[v].label,
          href: qs(v),
          count: v === "all" ? (n.prospect ?? 0) + (n.contacted ?? 0) + (n.in_discovery ?? 0) : n[VIEWS[v].stages[0]] ?? 0,
        }))}
      />

      <form className="card my-4 grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-6" role="search">
        <input type="hidden" name="view" value={view} />
        <Sel name="ctype" value={ctype} options={codesOf(typeList)} labels={typeLabels} placeholder="Any customer type" />
        <Sel name="sector" value={sector} options={codesOf(sectorList)} labels={sectorLabels} placeholder="Any sector" />
        <Sel name="interest" value={interest} options={categories.map((c) => c.id as string)} labels={Object.fromEntries(categories.map((c) => [c.id, c.name]))} placeholder="Any product interest" />
        <Sel name="source" value={source} options={OPT.acquisitionSource} placeholder="Found any way" />
        <Sel name="sub_city" value={subCity} options={OPT.subCity} placeholder="Any sub-city" />
        <div className="flex gap-2">
          <button className="btn-primary flex-1">Filter</button>
          {filtered && (
            <Link href={qs(view)} className="btn-ghost">
              Clear
            </Link>
          )}
        </div>
      </form>

      {VIEWS[view].help && <p className="mb-2 text-sm text-muted">{VIEWS[view].help}</p>}
      {rows.length === 0 ? (
        <Empty>{filtered ? "No prospects match these filters." : "Nobody here yet."}</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((b) => {
            const nf = b.next_follow_up ? String(b.next_follow_up) : null;
            return (
              <li key={b.id} className="card flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Link href={`/customers/${b.id}`} className="font-semibold hover:underline">
                    {b.trading_name}
                  </Link>{" "}
                  <span className="text-xs text-muted">{b.code}</span>
                  <div className="mt-0.5 text-sm text-muted">
                    {b.customer_type ? (typeLabels[b.customer_type] ?? label(b.customer_type)) : b.customer_kind === "individual" ? "Person" : "Business"}
                    {Array.isArray(b.sectors) && b.sectors.length > 0 && <> · {(b.sectors as string[]).map((s) => sectorLabels[s] ?? label(s)).join(", ")}</>}
                    {b.location && <> · {b.location}</>}
                    {b.phone && <> · {displayPhone(b.phone)}</>}
                  </div>
                  {(b.interests || b.notes) && (
                    <div className="mt-0.5 text-sm">
                      {b.interests && <span>Might want: {b.interests}</span>}
                      {b.interests && b.notes && " · "}
                      {b.notes && <span className="text-muted">{String(b.notes).slice(0, 120)}</span>}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  {b.acquisition_source && <Chip>{label(b.acquisition_source)}</Chip>}
                  {nf ? <Chip tone={nf < today ? "danger" : "info"}>{nf < today ? "Late: " : "Contact "}{fmtDate(nf)}</Chip> : <Chip tone="warn">No contact planned</Chip>}
                  <Link href={`/customers/${b.id}/log`} className="btn-ghost px-3 py-1 text-sm">
                    Record conversation
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function Sel({ name, value, options, placeholder, labels }: { name: string; value: string; options: readonly string[]; placeholder: string; labels?: Record<string, string> }) {
  return (
    <select name={name} defaultValue={value} className="inp" aria-label={placeholder}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {labels?.[o] ?? label(o)}
        </option>
      ))}
    </select>
  );
}
