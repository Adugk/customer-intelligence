// Forms for exclusivity and recurring-supply agreements (new and edit).
import type { Row } from "@/lib/db";
import { saveExclusivity, saveSupply } from "@/lib/actions/agreements";
import { OPT } from "@/lib/options";
import { Area, DateInput, Details, Field, NumberInput, Select, Submit, Text } from "./ui";

function ProductPick({ products, value }: { products: Row[]; value?: unknown }) {
  return (
    <select className="inp" name="product_id" defaultValue={value ? String(value) : ""}>
      <option value="">— Not in the product list yet —</option>
      {products.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}

export function ExclusivityForm({ a, businessId, products, requestId, prefill }: { a?: Row; businessId: string; products: Row[]; requestId?: string | null; prefill?: Row }) {
  const v = a ?? prefill ?? {};
  return (
    <form action={saveExclusivity} className="space-y-4">
      {a && <input type="hidden" name="id" value={a.id} />}
      <input type="hidden" name="business_id" value={businessId} />
      {requestId && <input type="hidden" name="request_id" value={requestId} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Product or specification agreed *" className="sm:col-span-2">
          <Text name="title" defaultValue={v.title} required placeholder="e.g. 50ml oud perfume, black bottle, their own label" />
        </Field>
        <Field label="Linked product" hint="Linking it lets the app warn you if another customer asks for the same product.">
          <ProductPick products={products} value={v.product_id} />
        </Field>
        {!a && (
          <Field label="Status">
            <Select name="status" options={OPT.exclusivityStatus} defaultValue="proposed" blank={false} />
          </Field>
        )}
        <Field label="Exact specification" className="sm:col-span-2">
          <Area name="specification" defaultValue={v.specification} rows={2} placeholder="Size, colour, model, packaging, label…" />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium">What the customer commits to</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Minimum quantity">
            <NumberInput name="min_qty" defaultValue={v.min_qty} />
          </Field>
          <Field label="Unit">
            <Select name="min_unit" options={OPT.unit} defaultValue={v.min_unit ?? "piece"} />
          </Field>
          <Field label="or minimum value">
            <NumberInput name="min_value" defaultValue={v.min_value} />
          </Field>
          <Field label="Currency">
            <Select name="min_currency" options={OPT.currency} defaultValue={v.min_currency ?? "ETB"} />
          </Field>
          <Field label="Every" className="col-span-2">
            <Select name="min_period" options={OPT.commitPeriod} defaultValue={v.min_period} />
          </Field>
          <Field label="From">
            <DateInput name="start_date" defaultValue={v.start_date} />
          </Field>
          <Field label="Until">
            <DateInput name="end_date" defaultValue={v.end_date} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium">Who we won&apos;t sell it to</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Only sold to">
            <Select name="restriction" options={OPT.exclusivityRestriction} defaultValue={v.restriction ?? "this_customer_only"} blank={false} />
          </Field>
          <Field label="Which group or area" hint="Needed if it's a group of customers or an area.">
            <Text name="restriction_note" defaultValue={v.restriction_note} placeholder="e.g. Not to other shops in Bole" />
          </Field>
        </div>
      </fieldset>

      <Field label="Notes">
        <Area name="notes" defaultValue={v.notes} rows={2} />
      </Field>
      <Submit>{a ? "Save changes" : "Save agreement"}</Submit>
    </form>
  );
}

export function SupplyForm({ a, businessId, products, needs, requestId, prefill }: { a?: Row; businessId: string; products: Row[]; needs: Row[]; requestId?: string | null; prefill?: Row }) {
  const v = a ?? prefill ?? {};
  return (
    <form action={saveSupply} className="space-y-4">
      {a && <input type="hidden" name="id" value={a.id} />}
      <input type="hidden" name="business_id" value={businessId} />
      {requestId && <input type="hidden" name="request_id" value={requestId} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Product *" className="sm:col-span-2">
          <Text name="description" defaultValue={v.description} required placeholder="e.g. 25W USB-C chargers, white" />
        </Field>
        {needs.length > 0 && (
          <Field label="From their product needs">
            <select className="inp" name="requirement_id" defaultValue={v.requirement_id ?? ""}>
              <option value="">—</option>
              {needs.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.customer_description}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Linked product">
          <ProductPick products={products} value={v.product_id} />
        </Field>
        <Field label="Specification" className="sm:col-span-2">
          <Area name="specification" defaultValue={v.specification} rows={2} />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium">How much and how often</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Quantity each time *">
            <NumberInput name="qty" defaultValue={v.qty} />
          </Field>
          <Field label="Unit">
            <Select name="unit" options={OPT.unit} defaultValue={v.unit ?? "piece"} blank={false} />
          </Field>
          <Field label="Every">
            <NumberInput name="interval_value" defaultValue={v.interval_value ?? 1} step="1" />
          </Field>
          <Field label={" "}>
            <Select name="interval_unit" options={OPT.supplyInterval} defaultValue={v.interval_unit ?? "month"} blank={false} />
          </Field>
          <Field label="Next delivery needed by">
            <DateInput name="next_due" defaultValue={v.next_due} />
          </Field>
          <Field label="Start the request this many days before" className="col-span-1 sm:col-span-2">
            <NumberInput name="lead_days" defaultValue={v.lead_days ?? 14} step="1" />
          </Field>
          <Field label="For">
            <Select name="use_type" options={OPT.useType} defaultValue={v.use_type ?? "unsure"} blank={false} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border border-line p-3">
        <legend className="px-1 text-sm font-medium">Price</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Price" className="col-span-2">
            <Select name="price_basis" options={OPT.priceBasis} defaultValue={v.price_basis ?? "quote_each_time"} blank={false} />
          </Field>
          <Field label="Fixed price each">
            <NumberInput name="fixed_price" defaultValue={v.fixed_price} />
          </Field>
          <Field label="Currency">
            <Select name="price_currency" options={OPT.currency} defaultValue={v.price_currency ?? "ETB"} />
          </Field>
          <Field label="Price fixed until" className="col-span-2">
            <DateInput name="price_fixed_until" defaultValue={v.price_fixed_until} />
          </Field>
        </div>
        <p className="text-xs text-muted">Fill the fixed price only if you agreed one. Otherwise each round gets its own price.</p>
      </fieldset>

      <Details summary="More: delivery place, dates, notes" open={!!(a?.delivery_place || a?.start_date || a?.end_date || a?.notes)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Delivery place" className="sm:col-span-2">
            <Text name="delivery_place" defaultValue={v.delivery_place} />
          </Field>
          <Field label="Agreement starts">
            <DateInput name="start_date" defaultValue={v.start_date} />
          </Field>
          <Field label="Agreement ends">
            <DateInput name="end_date" defaultValue={v.end_date} />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <Area name="notes" defaultValue={v.notes} rows={2} />
          </Field>
        </div>
      </Details>
      <Submit>{a ? "Save changes" : "Save agreement"}</Submit>
    </form>
  );
}
