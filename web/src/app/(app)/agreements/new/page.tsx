import { notFound } from "next/navigation";
import { ExclusivityForm, SupplyForm } from "@/components/agreement-forms";
import { ErrorNote, PageHeader } from "@/components/ui";
import { one, q } from "@/lib/db";
import { isUuid } from "@/lib/forms";

export const dynamic = "force-dynamic";

export default async function NewAgreementPage({ searchParams }: PageProps<"/agreements/new">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const kind = get("kind") === "supply" ? "supply" : "exclusive";
  const bid = isUuid(get("customer")) ? get("customer") : null;
  if (!bid) notFound();
  const reqId = isUuid(get("request")) ? get("request") : null;
  const needId = isUuid(get("need")) ? get("need") : null;
  const [b, products, needs, r, need] = await Promise.all([
    one("select id, trading_name from business where id = $1", [bid]),
    q("select id, name from product order by name"),
    q("select id, customer_description, product_id from product_requirement where business_id = $1 and archived_at is null order by created_at", [bid]),
    reqId ? one("select * from sourcing_request where id = $1 and business_id = $2", [reqId, bid]) : Promise.resolve(undefined),
    needId ? one("select * from product_requirement where id = $1 and business_id = $2", [needId, bid]) : Promise.resolve(undefined),
  ]);
  if (!b) notFound();
  const back = r ? { href: `/requests/${r.id}`, label: "Back to request" } : { href: `/customers/${bid}#arrangements`, label: b.trading_name };

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={kind === "exclusive" ? "Exclusive agreement" : "Recurring supply agreement"}
        subtitle={
          kind === "exclusive"
            ? `${b.trading_name} gets this product only for themselves, in return for what they commit to buy. Record only what was actually agreed.`
            : `${b.trading_name} wants the same product again and again. Set it up once. Each delivery then becomes a request with one click.`
        }
        back={back}
      />
      <ErrorNote message={get("error") || null} />
      {r && kind === "supply" && (
        <p className="mb-4 rounded-lg bg-surface-2 p-3 text-sm">
          Request {r.code} will be linked as the first delivery. For “Next delivery needed by”, put the date of the <strong>following</strong> delivery.
        </p>
      )}
      {kind === "exclusive" ? (
        <ExclusivityForm
          businessId={bid}
          products={products}
          requestId={r?.id}
          prefill={r ? { title: r.description, specification: r.specification, product_id: r.product_id } : need ? { title: need.customer_description, product_id: need.product_id } : undefined}
        />
      ) : (
        <SupplyForm
          businessId={bid}
          products={products}
          needs={needs}
          requestId={r?.id}
          prefill={
            r
              ? {
                  description: r.description, specification: r.specification, product_id: r.product_id, requirement_id: r.requirement_id, qty: r.quantity,
                  unit: r.unit, use_type: r.use_type, delivery_place: r.delivery_place,
                }
              : need
                ? { description: need.customer_description, product_id: need.product_id, requirement_id: need.id }
                : undefined
          }
        />
      )}
    </div>
  );
}
