import Link from "next/link";
import { notFound } from "next/navigation";
import { SupplyForm } from "@/components/agreement-forms";
import { Card, Chip, Details, ErrorNote, KV, PageHeader, StatusChip } from "@/components/ui";
import { makeSupplyRequest, setSupplyStatus } from "@/lib/actions/agreements";
import { one, q } from "@/lib/db";
import { isUuid } from "@/lib/forms";
import { addDays, fmtDate, fmtNum, todayISO } from "@/lib/format";
import { label } from "@/lib/options";

export const dynamic = "force-dynamic";

export default async function SupplyPage({ params, searchParams }: PageProps<"/agreements/supply/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id)) notFound();
  const a = await one(
    `select a.*, b.trading_name, p.name as product_name, r.customer_description as need_name from supply_agreement a join business b on b.id = a.business_id
     left join product p on p.id = a.product_id left join product_requirement r on r.id = a.requirement_id where a.id = $1`,
    [id],
  );
  if (!a) notFound();
  const [requests, products, needs] = await Promise.all([
    q("select id, code, quantity, unit, needed_by, status from sourcing_request where supply_agreement_id = $1 order by created_at desc", [id]),
    q("select id, name from product order by name"),
    q("select id, customer_description, product_id from product_requirement where business_id = $1 and archived_at is null order by created_at", [a.business_id]),
  ]);
  const today = todayISO();
  const next = a.next_due ? String(a.next_due) : null;
  const startBy = next ? addDays(next, -Number(a.lead_days ?? 0)) : null;
  const pastEnd = a.end_date && next && next > String(a.end_date);
  const every = `${fmtNum(a.qty)} ${a.unit} every ${a.interval_value > 1 ? `${a.interval_value} ` : ""}${label(a.interval_unit).toLowerCase()}${a.interval_value > 1 ? "s" : ""}`;
  const priceFixed = a.price_basis === "fixed_until" && a.price_fixed_until;
  const priceExpired = priceFixed && String(a.price_fixed_until) < today;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={a.description}
        subtitle={
          <>
            Recurring supply {a.code} for{" "}
            <Link href={`/customers/${a.business_id}`} className="text-brand">
              {a.trading_name}
            </Link>{" "}
            · {every}
          </>
        }
        back={{ href: "/agreements", label: "Agreements" }}
      />
      <ErrorNote message={typeof sp.error === "string" ? sp.error : null} />
      <div className="mb-4 flex flex-wrap gap-1.5">
        <StatusChip status={a.status} />
        {priceExpired && <Chip tone="warn">Fixed price ended {fmtDate(a.price_fixed_until)}</Chip>}
        {pastEnd && <Chip tone="warn">Past its end date</Chip>}
      </div>

      <div className="space-y-4">
        {a.status === "active" && !pastEnd && (
          <Card title="Next delivery">
            {next ? (
              <p className="mb-3 text-sm">
                Next delivery needed by <strong>{fmtDate(next)}</strong>
                {startBy && (startBy <= today ? <> — <span className="text-amber-700 dark:text-amber-300">time to start looking for suppliers</span></> : <> — start looking for suppliers around {fmtDate(startBy)}</>)}.
              </p>
            ) : (
              <p className="mb-3 text-sm text-muted">No next date set. Making a request now will use today.</p>
            )}
            <form action={makeSupplyRequest}>
              <input type="hidden" name="id" value={id} />
              <button className="btn-primary">Make the request for this delivery</button>
            </form>
            <p className="mt-2 text-xs text-muted">This creates a request with these details and moves the next delivery date forward.</p>
          </Card>
        )}

        <Card title="Details">
          <KV
            items={[
              ["Quantity", every],
              ["For", label(a.use_type)],
              ["Their product need", a.requirement_id ? <Link href={`/requirements/${a.requirement_id}`} className="text-brand">{a.need_name}</Link> : null],
              ["Product", a.product_name],
              ["Exact details", a.specification],
              ["Price", priceFixed ? `${fmtNum(a.fixed_price, 2)} ${a.price_currency ?? ""} each, fixed until ${fmtDate(a.price_fixed_until)}` : "New price each time"],
              ["Delivery place", a.delivery_place],
              ["Start looking for suppliers", `${a.lead_days} days before each delivery`],
              ["Agreement dates", a.start_date || a.end_date ? `${a.start_date ? fmtDate(a.start_date) : "…"} to ${a.end_date ? fmtDate(a.end_date) : "no end date"}` : null],
              ["Notes", a.notes ? <span className="whitespace-pre-line">{a.notes}</span> : null],
            ]}
          />
        </Card>

        <Card title="Requests so far">
          {requests.length === 0 ? (
            <p className="text-sm text-muted">No requests yet.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {requests.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/requests/${r.id}`} className="hover:underline">
                    <span className="text-muted">{r.code}</span> · {fmtNum(r.quantity)} {r.unit}
                    {r.needed_by && <> · needed {fmtDate(r.needed_by)}</>}
                  </Link>
                  <StatusChip status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Change status">
          <div className="space-y-2">
            {["active", "paused", "ended"]
              .filter((s) => s !== a.status)
              .map((s) => (
                <form key={s} action={setSupplyStatus} className="flex flex-col gap-2 sm:flex-row">
                  <input type="hidden" name="id" value={id} />
                  <input type="hidden" name="to" value={s} />
                  <input name="note" className="inp flex-1" placeholder="Note (optional)" maxLength={500} />
                  <button className="btn-ghost">{s === "active" ? (a.status === "ended" ? "Re-open" : "Make active again") : s === "paused" ? "Pause" : "End it"}</button>
                </form>
              ))}
          </div>
        </Card>

        <Details summary="Edit the agreement">
          <SupplyForm a={a} businessId={a.business_id} products={products} needs={needs} />
        </Details>
      </div>
    </div>
  );
}
