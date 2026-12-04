import Link from "next/link";
import { Chip, Empty, PageHeader, StatusChip, StatusLegend, Tabs } from "@/components/ui";
import { q } from "@/lib/db";
import { codesOf, getList, labelsOf } from "@/lib/lists";
import { fmtDate, fmtNum, todayISO } from "@/lib/format";
import { isOneOf, label, OPT } from "@/lib/options";

export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "open";
  const methodList = await getList("purchase_method");
  const methodLabels = labelsOf(methodList);
  const method = typeof sp.method === "string" && (codesOf(methodList).includes(sp.method) || sp.method === "none") ? sp.method : "";
  const params: unknown[] = [];
  const conds = [
    status === "open" ? "r.status in ('new','needs_details','ready','finding_suppliers','quote_sent')"
    : isOneOf(OPT.requestStatus, status) ? `r.status = $${params.push(status)}` : "true",
  ];
  if (method === "none") conds.push("r.purchase_method is null");
  else if (method) conds.push(`r.purchase_method = $${params.push(method)}`);
  const where = conds.join(" and ");
  const rows = await q(
    `select r.*, b.trading_name, b.customer_kind,
       (select count(*)::int from supplier_quote sq where sq.sourcing_case_id = r.sourcing_case_id) as supplier_quotes
     from sourcing_request r join business b on b.id = r.business_id
     where ${where} order by (r.needed_by is null), r.needed_by, r.created_at desc limit 300`,
    params,
  );
  const today = todayISO();
  const filters = [
    ["open", "Open"], ["needs_details", "Needs details"], ["finding_suppliers", "Finding suppliers"], ["quote_sent", "Quote sent"], ["confirmed", "Ordered"], ["completed", "Completed"], ["all", "All"],
  ];
  return (
    <>
      <PageHeader
        title="Requests"
        subtitle="Products customers asked you to find. A request becomes an order once the customer confirms in writing or pays."
        actions={
          <Link href="/requests/new" className="btn-primary">
            + New request
          </Link>
        }
      />
      <Tabs current={status} tabs={filters.map(([k, l]) => ({ key: k, label: l, href: `/requests?status=${k}${method ? `&method=${method}` : ""}` }))} />
      <details className="mb-3 text-sm" open={!!method}>
        <summary className="cursor-pointer text-muted">Filter by buying method{method ? `: ${method === "none" ? "Not chosen" : (methodLabels[method] ?? label(method))}` : ""}</summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[["", "Any"], ...methodList.filter((m) => !m.archived).map((m) => [m.code, m.label]), ["none", "Not chosen"]].map(([k, l]) => (
            <Link key={k || "any"} href={`/requests?status=${status}${k ? `&method=${k}` : ""}`} className={`chip min-h-9 px-3 ${method === k ? "bg-brand text-brand-ink" : "bg-surface-2 text-muted"}`}>
              {l}
            </Link>
          ))}
        </div>
      </details>
      <StatusLegend />
      {rows.length === 0 ? (
        <Empty>No requests here. Tap “New request” to add one.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => {
            const late = r.needed_by && String(r.needed_by) < today && !["completed", "cancelled", "declined"].includes(r.status);
            return (
              <li key={r.id}>
                <Link href={`/requests/${r.id}`} className="card flex flex-col gap-2 p-3 hover:bg-surface-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="font-semibold">
                      {fmtNum(r.quantity)} × {r.description}
                    </div>
                    <div className="text-sm text-muted">
                      {r.trading_name}{r.use_type !== "unsure" && <> · {label(r.use_type)}</>} · {r.code}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 sm:justify-end">
                    <StatusChip status={r.status} />
                    {r.purchase_method && <Chip tone="brand">{methodLabels[r.purchase_method] ?? label(r.purchase_method)}</Chip>}
                    {r.use_type === "unsure" && <Chip tone="warn">Personal or business? Not set</Chip>}
                    {r.needed_by && <Chip tone={late ? "danger" : "neutral"}>Needed by {fmtDate(r.needed_by)}</Chip>}
                    {r.supplier_quotes > 0 && <Chip>{r.supplier_quotes} supplier {r.supplier_quotes === 1 ? "quote" : "quotes"}</Chip>}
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
