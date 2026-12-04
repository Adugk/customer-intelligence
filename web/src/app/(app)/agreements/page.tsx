import Link from "next/link";
import { Chip, Empty, PageHeader, StatusChip, Tabs } from "@/components/ui";
import { makeSupplyRequest } from "@/lib/actions/agreements";
import { supplyDue } from "@/lib/agreements";
import { q } from "@/lib/db";
import { fmtDate, fmtNum, todayISO } from "@/lib/format";
import { label } from "@/lib/options";

export const dynamic = "force-dynamic";

const VIEWS = { current: "Active now", exclusive: "Exclusive", supply: "Recurring supply", ended: "Ended" } as const;
type View = keyof typeof VIEWS;

export default async function AgreementsPage({ searchParams }: PageProps<"/agreements">) {
  const sp = await searchParams;
  const view: View = typeof sp.view === "string" && sp.view in VIEWS ? (sp.view as View) : "current";
  const [rows, due] = await Promise.all([
    q(
      `select 'exclusive' as kind, e.id, e.code, e.title, e.status, e.end_date as until, null::date as next_due, e.business_id, b.trading_name,
         e.restriction, e.min_qty, e.min_unit, e.min_period, null::numeric as qty, null::text as unit, null::int as interval_value, null::text as interval_unit
       from exclusivity_agreement e join business b on b.id = e.business_id
       union all
       select 'supply', a.id, a.code, a.description, a.status, a.end_date, a.next_due, a.business_id, b.trading_name,
         null, null, null, null, a.qty, a.unit, a.interval_value, a.interval_unit
       from supply_agreement a join business b on b.id = a.business_id
       order by code desc`,
    ),
    supplyDue(),
  ]);
  const shown = rows.filter((r) =>
    view === "ended" ? ["ended", "breached"].includes(r.status) : !["ended", "breached"].includes(r.status) && (view === "current" || r.kind === view),
  );
  const count = (v: View) =>
    rows.filter((r) => (v === "ended" ? ["ended", "breached"].includes(r.status) : !["ended", "breached"].includes(r.status) && (v === "current" || r.kind === v))).length;
  const today = todayISO();

  return (
    <>
      <PageHeader
        title="Agreements"
        subtitle="Products we promised to sell only to one customer, and recurring supply that is set up once and repeated. Start one from a customer's page or from a request."
      />

      {due.length > 0 && (
        <div className="card mb-4 p-3">
          <h2 className="mb-2 font-semibold">Recurring supply: time to order</h2>
          <ul className="divide-y divide-line text-sm">
            {due.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <Link href={`/agreements/supply/${d.id}`} className="font-medium hover:underline">
                    {d.trading_name}
                  </Link>{" "}
                  · {fmtNum(d.qty)} {d.unit} {d.description} · needed {fmtDate(d.next_due)}
                  {String(d.next_due) < today && <Chip tone="danger">Late</Chip>}
                </span>
                <form action={makeSupplyRequest}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="btn-primary px-3 py-1 text-sm">Make the request</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Tabs current={view} tabs={(Object.keys(VIEWS) as View[]).map((v) => ({ key: v, label: VIEWS[v], href: `/agreements?view=${v}`, count: count(v) }))} />
      <div className="mt-4">
        {shown.length === 0 ? (
          <Empty>
            {rows.length === 0
              ? "No agreements yet. Open a customer and use “Buying arrangements” to add one."
              : "Nothing here."}
          </Empty>
        ) : (
          <ul className="space-y-2">
            {shown.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/agreements/${r.kind}/${r.id}`}
                  className="card flex flex-col gap-2 p-3 hover:bg-surface-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">
                      {r.title} <span className="text-xs font-normal text-muted">{r.code}</span>
                    </div>
                    <div className="text-sm text-muted">
                      {r.trading_name} ·{" "}
                      {r.kind === "exclusive" ? (
                        <>
                          Exclusive · {label(r.restriction)}
                          {r.min_qty && <> · at least {fmtNum(r.min_qty)} {r.min_unit} {r.min_period ? label(r.min_period).toLowerCase() : ""}</>}
                        </>
                      ) : (
                        <>
                          {fmtNum(r.qty)} {r.unit} every {r.interval_value > 1 ? `${r.interval_value} ` : ""}
                          {label(r.interval_unit).toLowerCase()}
                          {r.interval_value > 1 ? "s" : ""}
                          {r.next_due && <> · next {fmtDate(r.next_due)}</>}
                        </>
                      )}
                      {r.until && <> · until {fmtDate(r.until)}</>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip tone="brand">{r.kind === "exclusive" ? "Exclusive" : "Recurring"}</Chip>
                    <StatusChip status={r.status} />
                    {r.until && String(r.until) < today && !["ended", "breached"].includes(r.status) && <Chip tone="warn">End date passed</Chip>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
