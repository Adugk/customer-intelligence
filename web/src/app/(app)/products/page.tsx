import { PhotoStrip } from "@/components/photos";
import { photosFor } from "@/lib/photos";
import Link from "next/link";
import { Area, Card, Details, Empty, ErrorNote, Field, NumberInput, PageHeader, Select, Submit, Tabs, Text } from "@/components/ui";
import { markRequested, saveProduct } from "@/lib/actions/products";
import { q, type Row } from "@/lib/db";
import { fmtNum } from "@/lib/format";
import { OPT } from "@/lib/options";

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const sp = await searchParams;
  const tab = sp.tab === "potential" ? "potential" : "requested";
  const [all, categories] = await Promise.all([
    q(
      `select p.*, c.name as category_name,
         (select count(*)::int from product_requirement r where r.product_id = p.id and r.archived_at is null) as reqs,
         (select count(*)::int from sourcing_request s where s.product_id = p.id) as requests,
         (select count(distinct o.supplier_id)::int from supplier_offer o join supplier s on s.id = o.supplier_id where o.product_id = p.id and o.is_active and s.archived_at is null) as suppliers
       from product p left join product_category c on c.id = p.category_id order by p.name`,
    ),
    q("select c.id, c.name, p.name as parent from product_category c left join product_category p on p.id = c.parent_id order by coalesce(p.sort_order, c.sort_order), (c.parent_id is not null), c.sort_order"),
  ]);
  const products = all.filter((p) => (p.stage ?? "requested") === tab);
  const photoMap = await photosFor("product", products.map((p) => p.id as string));
  const count = (s: string) => all.filter((p) => (p.stage ?? "requested") === s).length;
  const potential = tab === "potential";
  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Products"
        subtitle={
          potential
            ? "Products you think might sell well. They stay here, apart from customer demand, until a customer asks for one."
            : "Products customers have asked for or ordered. Customers' needs and suppliers' offers link to these."
        }
      />
      <Tabs
        current={tab}
        tabs={[
          { key: "requested", label: "Requested", href: "/products", count: count("requested") },
          { key: "potential", label: "Potential", href: "/products?tab=potential", count: count("potential") },
        ]}
      />
      <ErrorNote message={typeof sp.error === "string" ? sp.error : null} />
      <div className="mb-4">
        <Details summary={potential ? "+ Add a potential product" : "+ Add a product"} open={products.length === 0}>
          <ProductForm categories={categories} stage={tab} />
        </Details>
      </div>
      {products.length === 0 ? (
        <Empty>
          {potential
            ? "No potential products yet. Add products you like and think could sell — they won't mix with what customers asked for."
            : "No requested products yet. They are added for you when you record a customer's request."}
        </Empty>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <Card key={p.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-muted">
                    {p.code} · {p.category_name ?? "No category"} {p.brand && `· ${p.brand}`} {p.model_sku && `· ${p.model_sku}`} · counted in {p.standard_unit}s
                  </div>
                </div>
                <span className="flex flex-wrap gap-1.5">
                  {potential ? (
                    <span className="chip bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200">Potential</span>
                  ) : (
                    <span className="chip bg-surface-2 text-muted">{p.requests === 1 ? "1 request" : `${p.requests} requests`}</span>
                  )}
                  <Link href={`/suppliers?q=${encodeURIComponent(p.name)}`} className="chip bg-surface-2 text-muted">
                    {p.suppliers === 1 ? "1 supplier" : `${p.suppliers} suppliers`}
                  </Link>
                </span>
              </div>
              {(p.potential_reason || p.seen_where || p.est_cost != null || p.est_sell_price != null || p.reference_link) && (
                <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                  {p.potential_reason && <Info label="Why it could sell">{p.potential_reason}</Info>}
                  {p.seen_where && <Info label="Where I saw it">{p.seen_where}</Info>}
                  {p.est_cost != null && <Info label="Rough cost in Dubai">{`${fmtNum(p.est_cost)} ${p.est_cost_currency ?? ""}`}</Info>}
                  {p.est_sell_price != null && <Info label="Could sell for here">{`${fmtNum(p.est_sell_price)} ETB`}</Info>}
                  {p.reference_link && (
                    <Info label="Web link">
                      <a href={p.reference_link} target="_blank" rel="noreferrer" className="break-all text-brand">
                        Open
                      </a>
                    </Info>
                  )}
                </dl>
              )}
              <div className="mt-2">
                <PhotoStrip entity="product" id={p.id} path="/products" photos={photoMap[p.id] ?? []} />
              </div>
              {p.key_specifications && <pre className="mt-2 font-sans text-sm whitespace-pre-wrap text-muted">{p.key_specifications}</pre>}
              <div className="mt-2 flex flex-wrap items-start gap-2">
                <Details summary="Edit">
                  <ProductForm categories={categories} p={p} stage={tab} />
                </Details>
                {potential && (
                  <form action={markRequested}>
                    <input type="hidden" name="product_id" value={p.id} />
                    <button className="btn-ghost text-sm">A customer asked for it → move to Requested</button>
                  </form>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="inline text-muted">{label}: </dt>
      <dd className="inline">{children}</dd>
    </div>
  );
}

function ProductForm({ categories, p, stage }: { categories: Row[]; p?: Row; stage: string }) {
  const potential = stage === "potential";
  return (
    <form action={saveProduct} className="space-y-3">
      {p && <input type="hidden" name="product_id" value={p.id} />}
      <input type="hidden" name="stage" value={stage} />
      <Field label="Name *" hint="Example: Samsung – Charger – EP-TA800 – 25W">
        <Text name="name" defaultValue={p?.name} required />
      </Field>
      {potential && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Why could it sell?" className="sm:col-span-2" hint="e.g. Selling fast in Deira, nobody in Bole has it">
            <Area name="potential_reason" defaultValue={p?.potential_reason} rows={2} />
          </Field>
          <Field label="Where did you see it?" hint="A shop, market, TikTok…">
            <Text name="seen_where" defaultValue={p?.seen_where} />
          </Field>
          <Field label="Web link (shop page, TikTok…)">
            <Text name="reference_link" defaultValue={p?.reference_link} placeholder="https://…" />
          </Field>
          <Field label="Rough cost in Dubai (each)">
            <NumberInput name="est_cost" defaultValue={p?.est_cost} />
          </Field>
          <Field label="Cost currency">
            <Select name="est_cost_currency" options={OPT.currency} defaultValue={p?.est_cost_currency ?? "AED"} blank={false} />
          </Field>
          <Field label="Could sell for here (ETB each)">
            <NumberInput name="est_sell_price" defaultValue={p?.est_sell_price} />
          </Field>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category">
          <select className="inp" name="category_id" defaultValue={p?.category_id ?? ""}>
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parent ? `${c.parent} › ${c.name}` : c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Brand">
          <Text name="brand" defaultValue={p?.brand} placeholder="or Generic/Unbranded" />
        </Field>
        <Field label="Model or item code">
          <Text name="model_sku" defaultValue={p?.model_sku} />
        </Field>
        <Field label="Barcode (optional)" hint="The number under the barcode: 8, 12, 13 or 14 digits.">
          <Text name="barcode_gtin" defaultValue={p?.barcode_gtin} inputMode="numeric" />
        </Field>
        <Field label="Unit (how it is counted)">
          <Select name="standard_unit" options={OPT.unit} defaultValue={p?.standard_unit ?? "piece"} blank={false} />
        </Field>
        <Field label="Pieces per pack">
          <NumberInput name="units_per_pack" defaultValue={p?.units_per_pack} />
        </Field>
      </div>
      <Field label="Main details" hint="One per line, e.g. 'Power: 25W'">
        <Area name="key_specifications" defaultValue={p?.key_specifications} rows={3} />
      </Field>
      <Submit>{p ? "Save" : potential ? "Add potential product" : "Add product"}</Submit>
    </form>
  );
}
