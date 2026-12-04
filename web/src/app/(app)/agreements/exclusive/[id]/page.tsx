import Link from "next/link";
import { notFound } from "next/navigation";
import { ExclusivityForm } from "@/components/agreement-forms";
import { Card, Chip, Details, ErrorNote, KV, PageHeader, StatusChip } from "@/components/ui";
import { setExclusivityStatus } from "@/lib/actions/agreements";
import { one, q } from "@/lib/db";
import { isUuid } from "@/lib/forms";
import { fmtDate, fmtNum, todayISO } from "@/lib/format";
import { label } from "@/lib/options";

export const dynamic = "force-dynamic";

const MOVES: Record<string, { to: string; text: string; needsNote?: boolean }[]> = {
  proposed: [{ to: "active", text: "Customer agreed — make it active" }, { to: "ended", text: "Not agreed — close it", needsNote: true }],
  active: [{ to: "paused", text: "Pause", needsNote: true }, { to: "ended", text: "End it", needsNote: true }, { to: "breached", text: "Mark as broken", needsNote: true }],
  paused: [{ to: "active", text: "Make active again" }, { to: "ended", text: "End it", needsNote: true }],
  breached: [{ to: "active", text: "Sorted out — active again" }, { to: "ended", text: "End it", needsNote: true }],
  ended: [{ to: "active", text: "Re-open" }],
};

export default async function ExclusivityPage({ params, searchParams }: PageProps<"/agreements/exclusive/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!isUuid(id)) notFound();
  const a = await one(
    "select e.*, b.trading_name, p.name as product_name from exclusivity_agreement e join business b on b.id = e.business_id left join product p on p.id = e.product_id where e.id = $1",
    [id],
  );
  if (!a) notFound();
  const [requests, orders, products, others] = await Promise.all([
    q("select id, code, description, status, created_at from sourcing_request where exclusivity_id = $1 order by created_at desc", [id]),
    q(
      `select distinct o.id, o.code, o.status, o.confirmed_at from customer_order o join customer_order_line l on l.order_id = o.id
       join sourcing_request r on r.id = l.request_id where r.exclusivity_id = $1 order by o.confirmed_at desc`,
      [id],
    ),
    q("select id, name from product order by name"),
    a.product_id
      ? q(
          `select r.id, r.code, r.description, b.trading_name from sourcing_request r join business b on b.id = r.business_id
           where r.product_id = $1 and r.business_id <> $2 and r.status not in ('cancelled','declined','completed') order by r.created_at desc limit 10`,
          [a.product_id, a.business_id],
        )
      : Promise.resolve([]),
  ]);
  const today = todayISO();
  const inDates = (!a.start_date || String(a.start_date) <= today) && (!a.end_date || String(a.end_date) >= today);
  const commitment = [
    a.min_qty ? `${fmtNum(a.min_qty)} ${a.min_unit ?? ""}` : null,
    a.min_value ? `${fmtNum(a.min_value)} ${a.min_currency ?? ""}` : null,
  ].filter(Boolean).join(" or ");

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={a.title}
        subtitle={
          <>
            Exclusive agreement {a.code} for{" "}
            <Link href={`/customers/${a.business_id}`} className="text-brand">
              {a.trading_name}
            </Link>
          </>
        }
        back={{ href: "/agreements", label: "Agreements" }}
      />
      <ErrorNote message={typeof sp.error === "string" ? sp.error : null} />
      <div className="mb-4 flex flex-wrap gap-1.5">
        <StatusChip status={a.status} />
        {a.status === "active" && !inDates && <Chip tone="warn">Outside its dates, so not in effect</Chip>}
      </div>

      <div className="space-y-4">
        <Card title="What was agreed">
          <KV
            items={[
              ["Product", a.product_name ?? <span className="text-muted">Not linked to the product list</span>],
              ["Exact details", a.specification],
              ["Customer commits to", commitment ? `${commitment}${a.min_period ? ` ${label(a.min_period).toLowerCase()}` : ""}` : <span className="text-muted">Not recorded</span>],
              ["Dates", a.start_date || a.end_date ? `${a.start_date ? fmtDate(a.start_date) : "…"} to ${a.end_date ? fmtDate(a.end_date) : "no end date"}` : "No dates set"],
              ["Only sold to", `${label(a.restriction)}${a.restriction_note ? ` — ${a.restriction_note}` : ""}`],
              ["Notes", a.notes],
              ["History", a.status_note ? <span className="whitespace-pre-line">{a.status_note}</span> : null],
            ]}
          />
        </Card>

        {others.length > 0 && a.status === "active" && (
          <Card title="Other customers asking for this product">
            <p className="mb-2 text-sm text-muted">Check this agreement before buying for them.</p>
            <ul className="divide-y divide-line text-sm">
              {others.map((r) => (
                <li key={r.id} className="py-2">
                  <Link href={`/requests/${r.id}`} className="text-brand">
                    {r.code}
                  </Link>{" "}
                  · {r.trading_name} · {r.description}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card title="Requests and orders under this agreement">
          {requests.length + orders.length === 0 ? (
            <p className="text-sm text-muted">None yet. When you make a request with “Exclusive” as the buying method, link it to this agreement.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {requests.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/requests/${r.id}`} className="hover:underline">
                    <span className="text-muted">Request {r.code}</span> · {r.description}
                  </Link>
                  <StatusChip status={r.status} />
                </li>
              ))}
              {orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/orders/${o.id}`} className="hover:underline">
                    <span className="text-muted">Order {o.code}</span> · confirmed {fmtDate(o.confirmed_at)}
                  </Link>
                  <StatusChip status={o.status} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3">
            <Link href={`/requests/new?customer=${a.business_id}`} className="text-sm text-brand">
              + New request for {a.trading_name}
            </Link>
          </div>
        </Card>

        <Card title="Change status">
          <div className="space-y-2">
            {(MOVES[a.status] ?? []).map((m) => (
              <form key={m.to} action={setExclusivityStatus} className="flex flex-col gap-2 sm:flex-row">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="to" value={m.to} />
                <input name="note" className="inp flex-1" placeholder={m.needsNote ? "What happened? (needed)" : "Note (optional)"} required={m.needsNote} maxLength={500} />
                <button className={m.to === "breached" ? "btn-ghost text-red-700 dark:text-red-300" : "btn-ghost"}>{m.text}</button>
              </form>
            ))}
          </div>
        </Card>

        <Details summary="Edit the agreement">
          <ExclusivityForm a={a} businessId={a.business_id} products={products} />
        </Details>
      </div>
    </div>
  );
}
