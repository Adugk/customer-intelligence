import Link from "next/link";
import { notFound } from "next/navigation";
import { DateInput, ErrorNote, Field, MoreFields, NumberInput, PageHeader, Select, Submit, Text } from "@/components/ui";
import { createDirectOrder } from "@/lib/actions/orders";
import { one, q } from "@/lib/db";
import { isUuid } from "@/lib/forms";
import { todayISO } from "@/lib/format";
import { label, OPT } from "@/lib/options";

/** A customer orders outright: record the confirmed order in one step, with no request or quote to fill in. */
export default async function NewOrderPage({ searchParams }: PageProps<"/orders/new">) {
  const sp = await searchParams;
  const bid = typeof sp.customer === "string" && isUuid(sp.customer) ? sp.customer : null;
  if (!bid) return <PickCustomer />;
  const b = await one("select id, trading_name from business where id = $1", [bid]);
  if (!b) notFound();
  const products = await q("select name from product order by name limit 1000");
  return (
    <div className="max-w-3xl">
      <PageHeader title="New order" subtitle={`${b.trading_name} — they are ordering now, no price quote needed`} back={{ href: `/customers/${bid}`, label: "Back to customer" }} />
      <ErrorNote message={typeof sp.error === "string" ? sp.error : null} />
      <form action={createDirectOrder} className="card space-y-4 p-4">
        <input type="hidden" name="business_id" value={bid} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="What did they order? *" className="col-span-2 sm:col-span-4" hint="Pick from your products or type a new one — it is added to Products for you.">
            <input className="inp" name="description" list="product-names" required autoComplete="off" />
            <datalist id="product-names">
              {products.map((p) => (
                <option key={p.name} value={p.name} />
              ))}
            </datalist>
          </Field>
          <Field label="How many? *">
            <NumberInput name="qty" />
          </Field>
          <Field label="Counted in">
            <Select name="unit" options={OPT.unit} defaultValue="piece" blank={false} />
          </Field>
          <Field label="Price each *">
            <NumberInput name="unit_price" />
          </Field>
          <Field label="Currency">
            <Select name="currency" options={OPT.currency} defaultValue="ETB" blank={false} />
          </Field>
        </div>

        <fieldset className="rounded-lg border border-line p-3">
          <legend className="px-1 text-sm font-semibold">What is it for? *</legend>
          <p className="mb-2 text-xs text-muted">This decides how it can be brought to Ethiopia. Goods for resale always need the commercial import route.</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {OPT.useType
              .filter((u) => u !== "unsure")
              .map((u) => (
                <label key={u} className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10">
                  <input type="radio" name="use_type" value={u} required className="h-4 w-4 accent-[var(--brand)]" /> {label(u)}
                </label>
              ))}
          </div>
        </fieldset>

        <fieldset className="space-y-2 rounded-lg border border-line p-3 text-sm">
          <legend className="px-1 text-sm font-semibold">How did they confirm? *</legend>
          {OPT.acceptance.map((a) => (
            <label key={a} className="flex items-center gap-2">
              <input type="radio" name="acceptance" value={a} required className="h-4 w-4 accent-[var(--brand)]" />
              {a === "written" ? "In writing (message, email or signed)" : a === "deposit" ? "They paid a deposit" : "They paid in full"}
            </label>
          ))}
          <p className="text-xs text-muted">A spoken yes is not an order. Wait for a written yes or a payment.</p>
          <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
            <Field label="Amount paid">
              <NumberInput name="pay_amount" />
            </Field>
            <Field label="Paid by">
              <Select name="pay_method" options={OPT.paymentMethod} />
            </Field>
            <Field label="Receipt or transaction number">
              <Text name="pay_reference" />
            </Field>
            <Field label="Date paid">
              <DateInput name="pay_date" defaultValue={todayISO()} />
            </Field>
          </div>
        </fieldset>

        <MoreFields summary="Delivery date, our fee and notes (optional)">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Needed by">
              <DateInput name="needed_by" />
            </Field>
            <Field label="Our service fee" hint="Only if charged on top of the price each.">
              <NumberInput name="service_fee" />
            </Field>
            <Field label="Notes">
              <Text name="notes" />
            </Field>
          </div>
        </MoreFields>

        <Submit>Confirm order</Submit>
      </form>
    </div>
  );
}

async function PickCustomer() {
  const customers = await q("select id, trading_name, code from business where archived_at is null and merged_into_business_id is null order by trading_name limit 1000");
  return (
    <div className="max-w-xl">
      <PageHeader title="New order" subtitle="Which customer is ordering?" />
      <form className="card space-y-4 p-4">
        <label className="block">
          <span className="lbl">Customer *</span>
          <select name="customer" required className="inp" defaultValue="">
            <option value="" disabled>
              — Choose a customer —
            </option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.trading_name} ({c.code})
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary">Continue</button>
          <Link href="/customers/new" className="text-sm text-brand">
            New customer? Add them first
          </Link>
        </div>
      </form>
    </div>
  );
}
