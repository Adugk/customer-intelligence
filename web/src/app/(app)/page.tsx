import { getSimpleMode } from "@/lib/settings";
import Link from "next/link";
import { Card, Chip, Empty, PageHeader, ScorePill, StatusChip } from "@/components/ui";
import { FollowUpRow } from "@/components/follow-up-row";
import { makeSupplyRequest } from "@/lib/actions/agreements";
import { supplyDue } from "@/lib/agreements";
import { scoreAllActiveRequirements } from "@/lib/data";
import { q } from "@/lib/db";
import { addDays, daysBetween, fmtDate, relDays, todayISO } from "@/lib/format";
import { nextPurchase, staleGroups } from "@/lib/scoring";

export default async function Dashboard() {
  const today = todayISO();
  const simple = await getSimpleMode();
  const [due, counts, orphans, scored, supply] = await Promise.all([
    q(
      `select f.*, b.trading_name, b.code as business_code, s.display_name as supplier_name, r.customer_description, c.name as contact_name, c.phone_primary
       from follow_up f left join business b on b.id = f.business_id
       left join supplier s on s.id = f.supplier_id
       left join product_requirement r on r.id = f.requirement_id
       left join contact c on c.id = f.contact_id
       where f.status = 'open' and f.due_date <= $1 and coalesce(b.archived_at, s.archived_at) is null
       order by f.due_date, f.created_at limit 30`,
      [addDays(today, 0)],
    ),
    q(
      `select
        (select count(*)::int from business where archived_at is null) as businesses,
        (select count(*)::int from product_requirement r join business b on b.id = r.business_id where r.archived_at is null and b.archived_at is null and r.demand_status in ('interested','specified','qualified')) as active_reqs,
        (select count(*)::int from product_requirement r join business b on b.id = r.business_id where r.archived_at is null and b.archived_at is null and r.demand_status = 'qualified') as qualified,
        (select count(*)::int from opportunity where stage not in ('closed_won','closed_lost','cancelled')) as open_opps,
        (select count(*)::int from follow_up where status = 'open' and due_date > $1 and due_date <= $2) as upcoming`,
      [today, addDays(today, 7)],
    ),
    q(
      `select b.id, b.code, b.trading_name, b.relationship_stage,
         (select count(*)::int from product_requirement r where r.business_id = b.id and r.archived_at is null and r.demand_status in ('interested','specified','qualified')) as active_reqs,
         (select count(*)::int from opportunity o where o.business_id = b.id and o.stage not in ('closed_won','closed_lost','cancelled')) as open_opps
       from business b
       where b.archived_at is null and b.relationship_stage not in ('do_not_contact','not_a_fit')
         and not exists (select 1 from follow_up f where f.business_id = b.id and f.status = 'open')
         and (exists (select 1 from product_requirement r where r.business_id = b.id and r.archived_at is null and r.demand_status in ('interested','specified','qualified'))
              or exists (select 1 from opportunity o where o.business_id = b.id and o.stage not in ('closed_won','closed_lost','cancelled')))
       order by b.updated_at desc limit 20`,
    ),
    scoreAllActiveRequirements(),
    supplyDue(),
  ]);
  const c = counts[0];
  const wip = (
    await q(`select
      (select count(*)::int from sourcing_request where status in ('new','needs_details')) as need_details,
      (select count(*)::int from sourcing_request where status in ('ready','finding_suppliers')) as finding,
      (select count(*)::int from customer_quote where status = 'sent') as quotes_waiting,
      (select count(*)::int from customer_order where status = 'confirmed') as to_buy,
      (select count(*)::int from purchase_order where status in ('sent','confirmed_by_supplier','part_received')) as to_receive,
      (select count(*)::int from customer_order where status in ('received','part_delivered')) as to_deliver`)
  )[0];
  const top = [...scored].filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
  const upcoming = scored
    .map((s) => ({ ...s, np: nextPurchase(s.req) }))
    .filter((s) => s.np.date && s.np.date >= today && daysBetween(today, s.np.date) <= 30)
    .sort((a, b) => (a.np.date! < b.np.date! ? -1 : 1))
    .slice(0, 10);
  const stale = scored.map((s) => ({ ...s, stale: staleGroups(s.req) })).filter((s) => s.stale.length).slice(0, 10);
  const overdue = due.filter((f) => String(f.due_date) < today);

  return (
    <>
      <PageHeader title="Today" subtitle={`${fmtDate(today)} · ${c.businesses} ${c.businesses === 1 ? "customer" : "customers"}${c.upcoming > 0 ? ` · ${c.upcoming} more follow-ups this week` : ""}`} />

      <h2 className="mb-2 text-sm font-semibold">Work in progress</h2>
      <p className="mb-2 text-xs text-muted">Each step of an order, from first request to delivery. Tap a step to see the list.</p>
      <ol className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        <Step n={1} label="Requests needing details" value={wip.need_details} href="/requests?status=needs_details" />
        <Step n={2} label="Finding suppliers" value={wip.finding} href="/requests?status=finding_suppliers" />
        <Step n={3} label="Quotes waiting for an answer" value={wip.quotes_waiting} href="/requests?status=quote_sent" />
        <Step n={4} label="Orders to buy" value={wip.to_buy} href="/orders" />
        <Step n={5} label="Goods to receive" value={wip.to_receive} href="/orders?view=supplier" />
        <Step n={6} label="Ready to deliver" value={wip.to_deliver} href="/orders" />
      </ol>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          title={
            <>
              Follow-ups for today {overdue.length > 0 && <Chip tone="danger">{overdue.length} late</Chip>}
            </>
          }
          action={<Link href="/follow-ups" className="text-sm text-brand">All</Link>}
          className="lg:col-span-2"
        >
          {due.length ? (
            <ul className="divide-y divide-line">
              {due.map((f) => (
                <FollowUpRow key={f.id} f={f} returnTo="/" />
              ))}
            </ul>
          ) : (
            <Empty>Nothing to do today.</Empty>
          )}
        </Card>

        {supply.length > 0 && (
          <Card title="Recurring supply: time to order" action={<Link href="/agreements" className="text-sm text-brand">Agreements</Link>}>
            <ul className="divide-y divide-line">
              {supply.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <Link href={`/agreements/supply/${a.id}`} className="min-w-0">
                    <span className="font-medium">{a.trading_name}</span> · {a.description}
                    <span className={`block text-xs ${String(a.next_due) < today ? "text-red-700 dark:text-red-300" : "text-muted"}`}>Needed {fmtDate(a.next_due)}</span>
                  </Link>
                  <form action={makeSupplyRequest}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="btn-ghost px-3 py-1 text-sm">Make request</button>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {orphans.length > 0 && (
        <Card title="Don't forget these customers" action={<span className="text-xs text-muted">Interested, but no follow-up planned</span>}>
          {orphans.length ? (
            <ul className="divide-y divide-line">
              {orphans.map((b) => (
                <li key={b.id} className="py-2.5">
                  <Link href={`/customers/${b.id}`} className="flex items-center justify-between gap-2">
                    <span className="font-medium">{b.trading_name}</span>
                    <span className="text-xs text-muted">
                      {b.active_reqs} products · {b.open_opps} deals
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Every interested customer has a follow-up planned.</Empty>
          )}
        </Card>
        )}

        {upcoming.length > 0 && (
        <Card title="Customers buying in the next 30 days">
          {upcoming.length ? (
            <ul className="divide-y divide-line">
              {upcoming.map((s) => (
                <li key={s.req.id} className="py-2.5">
                  <Link href={`/requirements/${s.req.id}`} className="block">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium">{s.req.customer_description}</span>
                      <span className="shrink-0 text-sm tabular-nums">{fmtDate(s.np.date)}</span>
                    </div>
                    <div className="text-xs text-muted">
                      {s.req.trading_name} · {relDays(s.np.date)} {s.np.predicted && "· worked out from how often they buy"}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No purchases expected in the next 30 days.</Empty>
          )}
        </Card>
        )}

        {!simple && top.length > 0 && (
        <Card title="Best chances to sell" action={<span className="text-xs text-muted">Highest priority score first</span>}>
          {top.length ? (
            <ul className="divide-y divide-line">
              {top.map((s) => (
                <li key={s.req.id} className="py-2.5">
                  <Link href={`/requirements/${s.req.id}`} className="flex items-center justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{s.req.customer_description}</span>
                      <span className="flex items-center gap-2 text-xs text-muted">
                        {s.req.trading_name} <StatusChip status={s.req.demand_status} />
                      </span>
                    </span>
                    <ScorePill score={s.score} completeness={s.completeness} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Add products to your customers to see them here.</Empty>
          )}
        </Card>
        )}

        {!simple && stale.length > 0 && (
        <Card title="Information to check again" action={<span className="text-xs text-muted">Prices and stock get old quickly</span>}>
          {stale.length ? (
            <ul className="divide-y divide-line">
              {stale.map((s) => (
                <li key={s.req.id} className="py-2.5">
                  <Link href={`/requirements/${s.req.id}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      <span className="font-medium">{s.req.customer_description}</span> <span className="text-xs text-muted">· {s.req.trading_name}</span>
                    </span>
                    <span className="shrink-0 text-xs text-amber-700 dark:text-amber-300">{s.stale.join(", ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Everything is up to date.</Empty>
          )}
        </Card>
        )}
      </div>
    </>
  );
}

/** One step of the order process. Steps with work in them stand out; empty steps stay quiet. */
function Step({ n, label, value, href }: { n: number; label: string; value: number; href: string }) {
  return (
    <li>
      <Link href={href} className={`card flex h-full items-start gap-2 p-3 hover:bg-surface-2 ${value > 0 ? "border-brand/50" : ""}`}>
        <span className="mt-0.5 text-xs text-muted tabular-nums">{n}.</span>
        <span>
          <span className={`block text-2xl font-semibold tabular-nums ${value > 0 ? "text-brand" : "text-muted"}`}>{value}</span>
          <span className="block text-xs text-muted">{label}</span>
        </span>
      </Link>
    </li>
  );
}
