// Exclusivity and recurring-supply agreements (docs/Business-Expansion-Design.md §4.3).
import { q, type QueryFn } from "./db";
import { addDays, todayISO } from "./format";

/** Next due date after `from`, by the agreement's interval. */
export function nextDueAfter(from: string, value: number, unit: string): string {
  if (unit === "week") return addDays(from, 7 * value);
  const [y, m, d] = from.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + value, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

/** An exclusivity counts while it is active and inside its dates. */
export const ACTIVE_EXCLUSIVITY_SQL = `e.status = 'active' and (e.start_date is null or e.start_date <= $TODAY) and (e.end_date is null or e.end_date >= $TODAY)`;

/**
 * Active exclusivity agreements held by OTHER customers for this product (or with a matching title when no
 * product is linked). Used to warn before sourcing the same thing for someone else.
 */
export async function exclusivityClashes(r: { business_id: string; product_id?: string | null; description?: string | null }, run: QueryFn = q) {
  if (!r.product_id && !r.description) return [];
  return run(
    `select e.id, e.code, e.title, e.end_date, e.restriction, e.restriction_note, b.trading_name
     from exclusivity_agreement e join business b on b.id = e.business_id
     where e.business_id <> $1 and ${ACTIVE_EXCLUSIVITY_SQL.replaceAll("$TODAY", "$4")}
       and (($2::uuid is not null and e.product_id = $2) or ($2::uuid is null and $3::text is not null and lower(e.title) = lower($3)))`,
    [r.business_id, r.product_id ?? null, r.description ?? null, todayISO()],
  );
}

/** Supply agreements whose next request should be made within their lead time (or are late). */
export async function supplyDue(run: QueryFn = q, businessId?: string) {
  return run(
    `select a.*, b.trading_name from supply_agreement a join business b on b.id = a.business_id
     where a.status = 'active' and a.next_due is not null and a.next_due - a.lead_days <= $1::date
       and (a.end_date is null or a.next_due <= a.end_date) ${businessId ? "and a.business_id = $2" : ""}
     order by a.next_due`,
    businessId ? [todayISO(), businessId] : [todayISO()],
  );
}

/** A customer's agreements, both kinds, for pick-lists and the profile. */
export async function customerAgreements(businessId: string, run: QueryFn = q) {
  return run(
    `select * from (
       select 'exclusive' as kind, id, code, title, status, end_date as until, null::date as next_due from exclusivity_agreement where business_id = $1
       union all
       select 'supply', id, code, description, status, end_date, next_due from supply_agreement where business_id = $1
     ) x order by status in ('ended','breached'), code`,
    [businessId],
  );
}
