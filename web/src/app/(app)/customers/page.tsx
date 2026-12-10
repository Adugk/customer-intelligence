import Link from "next/link";
import { AutoSubmit } from "@/components/auto-submit";
import { Chip, Empty, PageHeader, StatusChip } from "@/components/ui";
import { q } from "@/lib/db";
import { displayPhone, fmtDate, todayISO } from "@/lib/format";
import { isUuid } from "@/lib/forms";
import { codesOf, getList, labelsOf } from "@/lib/lists";
import { isOneOf, label, OPT } from "@/lib/options";

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const search = get("q").trim();
  const sector = get("sector");
  const stage = get("stage");
  const sourcing = get("sourcing");
  const subCity = get("sub_city");
  const has = get("has");
  const tag = get("tag");
  const kind = get("kind");
  const ctype = get("ctype");
  const interest = get("interest");
  const method = get("method");
  const [sectorList, typeList, categories, methodList] = await Promise.all([
    getList("sector"),
    getList("customer_type"),
    q("select id, name from product_category where parent_id is null order by sort_order, name"),
    getList("purchase_method"),
  ]);
  const sectorLabels = labelsOf(sectorList);
  const typeLabels = labelsOf(typeList);

  const where: string[] = ["b.archived_at is null"];
  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  if (search) {
    const s = p(`%${search.replace(/[%_]/g, "")}%`);
    const digits = search.replace(/\D/g, "");
    where.push(`(b.trading_name ilike ${s} or b.alternate_names ilike ${s} or b.code ilike ${s}
      or exists (select 1 from product_requirement r where r.business_id = b.id and r.customer_description ilike ${s})
      or exists (select 1 from contact c where c.business_id = b.id and c.name ilike ${s})
      or exists (select 1 from branch br where br.business_id = b.id and (br.area ilike ${s} or br.sub_city ilike ${s} or br.directions ilike ${s}))
      or exists (select 1 from sourcing_request sr where sr.business_id = b.id and sr.description ilike ${s})
      ${digits.length >= 4 ? `or exists (select 1 from contact c where c.business_id = b.id and c.phone_primary like ${p(`%${digits.slice(-8)}%`)})` : ""})`);
  }
  if (isOneOf(OPT.customerKind, kind)) where.push(`b.customer_kind = ${p(kind)}`);
  if (codesOf(sectorList).includes(sector)) where.push(`b.sectors ? ${p(sector)}`);
  if (codesOf(typeList).includes(ctype)) where.push(`b.customer_type = ${p(ctype)}`);
  if (codesOf(methodList).includes(method)) where.push(`b.preferred_methods ? ${p(method)}`);
  if (isUuid(interest)) {
    const c = p(interest);
    where.push(`(exists (select 1 from business_interest bi where bi.business_id = b.id and bi.category_id = ${c})
      or exists (select 1 from product_requirement r join product_category pc on pc.id = r.category_id where r.business_id = b.id and r.archived_at is null and (pc.id = ${c} or pc.parent_id = ${c})))`);
  }
  if (isOneOf(OPT.relationshipStage, stage)) where.push(`b.relationship_stage = ${p(stage)}`);
  if (isOneOf(OPT.sourcingStatus, sourcing)) where.push(`b.sourcing_status = ${p(sourcing)}`);
  if (isOneOf(OPT.subCity, subCity)) where.push(`exists (select 1 from branch br where br.business_id = b.id and br.sub_city = ${p(subCity)})`);
  if (has === "open_request") where.push(`exists (select 1 from sourcing_request sr where sr.business_id = b.id and sr.status not in ('completed','cancelled','declined'))`);
  if (has === "order") where.push(`exists (select 1 from customer_order o where o.business_id = b.id)`);
  if (has === "no_follow_up") where.push(`not exists (select 1 from follow_up f where f.business_id = b.id and f.status = 'open')`);
  if (has === "active") where.push(`exists (select 1 from product_requirement r where r.business_id = b.id and r.archived_at is null and r.demand_status in ('interested','specified','qualified'))`);
  if (has === "qualified") where.push(`exists (select 1 from product_requirement r where r.business_id = b.id and r.archived_at is null and r.demand_status = 'qualified')`);
  if (tag) where.push(`exists (select 1 from business_tag bt join tag t on t.id = bt.tag_id where bt.business_id = b.id and t.name = ${p(tag)})`);

  const rows = await q(
    `select b.id, b.code, b.trading_name, b.business_type, b.customer_type, b.customer_kind, b.relationship_stage, b.sourcing_status, b.sectors,
       (select concat_ws(', ', br.area, br.sub_city) from branch br where br.business_id = b.id order by br.is_main desc limit 1) as location,
       (select c.name from contact c where c.business_id = b.id order by c.is_primary desc, c.created_at limit 1) as contact_name,
       (select c.phone_primary from contact c where c.business_id = b.id order by c.is_primary desc, c.created_at limit 1) as phone,
       (select count(*)::int from product_requirement r where r.business_id = b.id and r.archived_at is null) as reqs,
       (select min(f.due_date) from follow_up f where f.business_id = b.id and f.status = 'open') as next_follow_up,
       (select max(i.occurred_at) from interaction i where i.business_id = b.id) as last_contact
     from business b where ${where.join(" and ")}
     order by b.updated_at desc limit 300`,
    params,
  );
  const tags = await q("select name from tag order by name");
  const today = todayISO();
  const activeFilters = [kind, ctype, sector, interest, method, stage, sourcing, subCity, has, tag].filter(Boolean).length;
  const filtered = [kind, ctype, sector, interest, method, stage, sourcing, subCity, has, tag].some(Boolean);

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle={`${rows.length} ${rows.length === 1 ? "customer" : "customers"}${filtered || search ? " found" : ""}`}
        actions={
          <>
            <Link href="/prospects" className="btn-ghost">
              Prospects
            </Link>
            <Link href="/customers/new" className="btn-primary">
              + New customer
            </Link>
          </>
        }
      />
      <form className="card mb-4 space-y-3 p-3" role="search">
        <AutoSubmit />
        <input className="inp" name="q" type="search" defaultValue={search} placeholder="Search by name, phone, person, place or product…" />
        <details open={filtered}>
          <summary className="cursor-pointer text-sm font-medium text-muted">
            More filters{activeFilters > 0 && <span className="ml-1 text-brand">({activeFilters} on)</span>}
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            <Sel name="kind" value={kind} options={OPT.customerKind} placeholder="Businesses and people" labels={{ business: "Businesses only", individual: "People only" }} />
            <Sel name="ctype" value={ctype} options={codesOf(typeList)} labels={typeLabels} placeholder="Any customer type" />
            <Sel name="sector" value={sector} options={codesOf(sectorList)} labels={sectorLabels} placeholder="Any sector" />
            <Sel name="interest" value={interest} options={categories.map((c) => c.id as string)} labels={Object.fromEntries(categories.map((c) => [c.id, c.name]))} placeholder="Any product interest" />
            <Sel name="method" value={method} options={codesOf(methodList)} labels={labelsOf(methodList)} placeholder="Any preferred buying method" />
            <Sel name="stage" value={stage} options={OPT.relationshipStage} placeholder="Any stage" />
            <Sel name="sourcing" value={sourcing} options={OPT.sourcingStatus} placeholder="Happy with suppliers? (any)" />
            <Sel name="sub_city" value={subCity} options={OPT.subCity} placeholder="Any sub-city" />
            <Sel name="has" value={has} options={["open_request", "order", "no_follow_up", "active", "qualified"]} placeholder="Requests and orders (any)" labels={{ open_request: "Has an open request", order: "Has ordered from us", no_follow_up: "No follow-up planned", active: "Wants products from us (older notes)", qualified: "Has a product ready to quote (older notes)" }} />
            <Sel name="tag" value={tag} options={tags.map((t) => t.name as string)} placeholder="Any tag" />
          </div>
        </details>
        <div className="flex gap-2">
          <button className="btn-primary">Search</button>
          {(filtered || search) && (
            <Link href="/customers" className="btn-ghost">
              Clear
            </Link>
          )}
        </div>
      </form>

      {rows.length === 0 ? (
        <Empty>
          {filtered || search ? "No customers found. Try fewer filters." : "No customers yet. Tap “New customer” to add the first one."}
        </Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((b) => {
            const nf = b.next_follow_up ? String(b.next_follow_up) : null;
            return (
              <li key={b.id}>
                <Link href={`/customers/${b.id}`} className="card flex flex-col gap-2 p-3 hover:bg-surface-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{b.trading_name}</span>
                      <span className="text-xs text-muted">{b.code}</span>
                    </div>
                    <div className="mt-0.5 text-sm text-muted">
                      {b.customer_type ? (typeLabels[b.customer_type] ?? label(b.customer_type)) : b.customer_kind === "individual" ? "Person" : label(b.business_type)}
                      {Array.isArray(b.sectors) && b.sectors.length > 0 && <> · {(b.sectors as string[]).slice(0, 2).map((s) => sectorLabels[s] ?? label(s)).join(", ")}{b.sectors.length > 2 && " …"}</>}
                      {b.location && <> · {b.location}</>}
                      {b.contact_name && <> · {b.contact_name}</>}
                      {b.phone && <> · {displayPhone(b.phone)}</>}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                    <StatusChip status={b.relationship_stage} />
                    {nf ? <Chip tone={nf < today ? "danger" : "neutral"}>{nf < today ? "Late: " : "Follow-up "}{fmtDate(nf)}</Chip> : <Chip tone="warn">No follow-up</Chip>}
                  </div>
                </Link>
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
    <select name={name} defaultValue={value} className="inp">
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {labels?.[o] ?? label(o)}
        </option>
      ))}
    </select>
  );
}
