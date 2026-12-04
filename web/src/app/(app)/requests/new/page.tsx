import Link from "next/link";
import { notFound } from "next/navigation";
import { RequestFields } from "@/components/request-fields";
import { ErrorNote, PageHeader, Submit } from "@/components/ui";
import { createRequest } from "@/lib/actions/requests";
import { one, q } from "@/lib/db";
import { isUuid } from "@/lib/forms";
import { customerAgreements } from "@/lib/agreements";
import { getList } from "@/lib/lists";

export default async function NewRequestPage({ searchParams }: PageProps<"/requests/new">) {
  const sp = await searchParams;
  const bid = typeof sp.customer === "string" && isUuid(sp.customer) ? sp.customer : null;
  if (!bid) return <PickCustomer />;
  const b = await one("select id, trading_name from business where id = $1", [bid]);
  if (!b) notFound();
  const reqId = typeof sp.need === "string" && isUuid(sp.need) ? sp.need : null;
  const [products, contacts, need, methods, agreements] = await Promise.all([
    q("select id, name from product order by name"),
    q("select id, name from contact where business_id = $1 order by is_primary desc", [bid]),
    reqId ? one("select * from product_requirement where id = $1 and business_id = $2", [reqId, bid]) : Promise.resolve(undefined),
    getList("purchase_method"),
    customerAgreements(bid),
  ]);
  const prefill = need
    ? { description: need.customer_description, quantity: need.next_purchase_qty ?? need.qty_per_order, unit: need.unit, product_id: need.product_id, needed_by: need.next_purchase_date, use_type: "unsure" }
    : undefined;
  return (
    <div className="max-w-3xl">
      <PageHeader title="New request" subtitle={b.trading_name} back={{ href: `/customers/${bid}`, label: "Back to customer" }} />
      <ErrorNote message={typeof sp.error === "string" ? sp.error : null} />
      <form action={createRequest} className="card space-y-4 p-4">
        <input type="hidden" name="business_id" value={bid} />
        {need && <input type="hidden" name="requirement_id" value={need.id} />}
        <RequestFields r={prefill} products={products} contacts={contacts} methods={methods} agreements={agreements.filter((a) => a.status !== "ended")} />
        <Submit>Save request</Submit>
      </form>
    </div>
  );
}

/** Step 1 when "New request" is started from the menu: choose the customer. */
async function PickCustomer() {
  const customers = await q("select id, trading_name, code from business where archived_at is null and merged_into_business_id is null order by trading_name limit 1000");
  return (
    <div className="max-w-xl">
      <PageHeader title="New request" subtitle="Which customer is asking?" />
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
