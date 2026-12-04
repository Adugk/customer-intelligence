"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { nextDueAfter } from "../agreements";
import { requireUser } from "../auth";
import { one, q, tx } from "../db";
import { choice, date, num, str, uuid } from "../forms";
import { fmtDate, todayISO } from "../format";
import { OPT } from "../options";
import { requestReadyGaps } from "../orders";

const go: (path: string, error?: string) => never = (path: string, error?: string) => {
  revalidatePath(path);
  redirect(`${path}${error ? `${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(error)}` : ""}`);
};

// ---------- exclusivity ----------

export async function saveExclusivity(fd: FormData) {
  await requireUser();
  const id = uuid(fd, "id");
  const bid = uuid(fd, "business_id");
  if (!bid) redirect("/agreements");
  const formPath = id ? `/agreements/exclusive/${id}` : `/agreements/new?kind=exclusive&customer=${bid}${uuid(fd, "request_id") ? `&request=${uuid(fd, "request_id")}` : ""}`;
  const title = str(fd, "title", 200);
  if (!title) go(formPath, "Please describe the product that was agreed.");
  const start = date(fd, "start_date");
  const end = date(fd, "end_date");
  if (start && end && end < start) go(formPath, "The end date is before the start date.");
  const restriction = choice(fd, "restriction", OPT.exclusivityRestriction) ?? "this_customer_only";
  const restrictionNote = str(fd, "restriction_note", 500);
  if (restriction !== "this_customer_only" && !restrictionNote) go(formPath, restriction === "territory" ? "Please name the area or market." : "Please name the customers in the group.");
  const vals = [
    bid, uuid(fd, "product_id"), title, str(fd, "specification", 2000), num(fd, "min_qty", { min: 0 }), choice(fd, "min_unit", OPT.unit),
    num(fd, "min_value", { min: 0 }), choice(fd, "min_currency", OPT.currency), choice(fd, "min_period", OPT.commitPeriod), start, end,
    restriction, restrictionNote, str(fd, "notes", 2000),
  ];
  let newId = id;
  if (id) {
    await q(
      `update exclusivity_agreement set business_id=$1, product_id=$2, title=$3, specification=$4, min_qty=$5, min_unit=$6, min_value=$7, min_currency=$8,
         min_period=$9, start_date=$10, end_date=$11, restriction=$12, restriction_note=$13, notes=$14, updated_at=now() where id=$15`,
      [...vals, id],
    );
  } else {
    newId = (
      await one(
        `insert into exclusivity_agreement (business_id, product_id, title, specification, min_qty, min_unit, min_value, min_currency, min_period,
           start_date, end_date, restriction, restriction_note, notes, status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
        [...vals, choice(fd, "status", OPT.exclusivityStatus) ?? "proposed"],
      )
    )!.id;
    const rid = uuid(fd, "request_id");
    if (rid) await q("update sourcing_request set exclusivity_id = $2, purchase_method = 'exclusive', updated_at = now() where id = $1 and business_id = $3", [rid, newId, bid]);
  }
  revalidatePath(`/customers/${bid}`);
  go(`/agreements/exclusive/${newId}`);
}

export async function setExclusivityStatus(fd: FormData) {
  await requireUser();
  const id = uuid(fd, "id");
  const to = choice(fd, "to", OPT.exclusivityStatus);
  if (!id || !to) redirect("/agreements");
  const note = str(fd, "note", 500);
  if ((to === "breached" || to === "ended" || to === "paused") && !note) go(`/agreements/exclusive/${id}`, "Please write what happened.");
  await q(
    "update exclusivity_agreement set status = $2, status_note = concat_ws(E'\\n', status_note, $3::text), updated_at = now() where id = $1",
    [id, to, note ? `${todayISO()}: ${note}` : null],
  );
  go(`/agreements/exclusive/${id}`);
}

// ---------- recurring supply ----------

export async function saveSupply(fd: FormData) {
  await requireUser();
  const id = uuid(fd, "id");
  const bid = uuid(fd, "business_id");
  if (!bid) redirect("/agreements");
  const formPath = id ? `/agreements/supply/${id}` : `/agreements/new?kind=supply&customer=${bid}${uuid(fd, "request_id") ? `&request=${uuid(fd, "request_id")}` : ""}`;
  const description = str(fd, "description", 300);
  const qty = num(fd, "qty", { min: 0 });
  if (!description) go(formPath, "Please describe the product.");
  if (!qty || qty <= 0) go(formPath, "Please enter the quantity for each delivery.");
  const intervalValue = Math.max(1, Math.round(num(fd, "interval_value", { min: 1, max: 52 }) ?? 1));
  const priceBasis = choice(fd, "price_basis", OPT.priceBasis) ?? "quote_each_time";
  const fixedPrice = num(fd, "fixed_price", { min: 0 });
  const fixedUntil = date(fd, "price_fixed_until");
  if (priceBasis === "fixed_until" && (!fixedPrice || !fixedUntil)) go(formPath, "For a fixed price, enter the price and the date it is fixed until.");
  const requirementId = uuid(fd, "requirement_id");
  let productId = uuid(fd, "product_id");
  if (!productId && requirementId) productId = (await one("select product_id from product_requirement where id = $1", [requirementId]))?.product_id ?? null;
  const vals = [
    bid, requirementId, productId, description, str(fd, "specification", 2000), qty, choice(fd, "unit", OPT.unit) ?? "piece", intervalValue,
    choice(fd, "interval_unit", OPT.supplyInterval) ?? "month", date(fd, "next_due"), Math.max(0, Math.round(num(fd, "lead_days", { min: 0, max: 120 }) ?? 14)),
    choice(fd, "use_type", OPT.useType) ?? "unsure", priceBasis, priceBasis === "fixed_until" ? fixedPrice : null, choice(fd, "price_currency", OPT.currency),
    priceBasis === "fixed_until" ? fixedUntil : null, str(fd, "delivery_place", 300), date(fd, "start_date"), date(fd, "end_date"), str(fd, "notes", 2000),
  ];
  let newId = id;
  if (id) {
    await q(
      `update supply_agreement set business_id=$1, requirement_id=$2, product_id=$3, description=$4, specification=$5, qty=$6, unit=$7, interval_value=$8,
         interval_unit=$9, next_due=$10, lead_days=$11, use_type=$12, price_basis=$13, fixed_price=$14, price_currency=$15, price_fixed_until=$16,
         delivery_place=$17, start_date=$18, end_date=$19, notes=$20, updated_at=now() where id=$21`,
      [...vals, id],
    );
  } else {
    newId = (
      await one(
        `insert into supply_agreement (business_id, requirement_id, product_id, description, specification, qty, unit, interval_value, interval_unit,
           next_due, lead_days, use_type, price_basis, fixed_price, price_currency, price_fixed_until, delivery_place, start_date, end_date, notes)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) returning id`,
        vals,
      )
    )!.id;
    const rid = uuid(fd, "request_id");
    if (rid) await q("update sourcing_request set supply_agreement_id = $2, purchase_method = 'recurring', updated_at = now() where id = $1 and business_id = $3", [rid, newId, bid]);
  }
  revalidatePath(`/customers/${bid}`);
  go(`/agreements/supply/${newId}`);
}

export async function setSupplyStatus(fd: FormData) {
  await requireUser();
  const id = uuid(fd, "id");
  const to = choice(fd, "to", OPT.supplyStatus);
  if (!id || !to) redirect("/agreements");
  await q("update supply_agreement set status = $2, notes = concat_ws(E'\\n', notes, $3::text), updated_at = now() where id = $1", [
    id, to, str(fd, "note", 500) ? `${todayISO()}: ${str(fd, "note", 500)}` : null,
  ]);
  go(`/agreements/supply/${id}`);
}

/** Creates this round's request from a supply agreement (no retyping) and moves the next due date on. */
export async function makeSupplyRequest(fd: FormData) {
  await requireUser();
  const id = uuid(fd, "id");
  if (!id) redirect("/agreements");
  const a = await one("select * from supply_agreement where id = $1", [id]);
  if (!a) redirect("/agreements");
  if (a.status !== "active") go(`/agreements/supply/${id}`, "This agreement is not active. Make it active first.");
  const today = todayISO();
  const due = a.next_due ? String(a.next_due) : today;
  const neededBy = due < today ? today : due;
  const contact = await one("select id from contact where business_id = $1 order by is_primary desc, created_at limit 1", [a.business_id]);
  const fixedNote =
    a.price_basis === "fixed_until" && a.price_fixed_until && String(a.price_fixed_until) >= neededBy
      ? `Agreed fixed price ${a.fixed_price} ${a.price_currency ?? ""} each (until ${fmtDate(a.price_fixed_until)}).`
      : null;
  const f = { description: a.description, quantity: Number(a.qty), use_type: a.use_type, needed_by: neededBy };
  const status = requestReadyGaps(f).length ? "needs_details" : "ready";
  const rid = await tx(async (run) => {
    const r = (
      await run(
        `insert into sourcing_request (business_id, contact_id, requirement_id, product_id, description, specification, quantity, unit, use_type,
           needed_by, delivery_place, purchase_method, supply_agreement_id, target_price, target_currency, notes, status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'recurring',$12,$13,$14,$15,$16) returning id`,
        [a.business_id, contact?.id ?? null, a.requirement_id, a.product_id, a.description, a.specification, a.qty, a.unit, a.use_type, neededBy,
          a.delivery_place, a.id, fixedNote ? a.fixed_price : null, fixedNote ? a.price_currency : null, fixedNote, status],
      )
    )[0];
    await run("insert into request_status_history (request_id, status, note) values ($1,$2,$3)", [r.id, status, `Made from recurring supply agreement ${a.code}`]);
    await run("update supply_agreement set next_due = $2, updated_at = now() where id = $1", [id, nextDueAfter(due, Number(a.interval_value), a.interval_unit)]);
    return r.id as string;
  });
  revalidatePath("/");
  revalidatePath(`/customers/${a.business_id}`);
  redirect(`/requests/${rid}`);
}

// ---------- preferred methods on the customer profile ----------

export async function savePreferredMethods(fd: FormData) {
  await requireUser();
  const bid = uuid(fd, "business_id");
  if (!bid) redirect("/customers");
  const valid = new Set((await q("select code from list_option where list_key = 'purchase_method'")).map((r) => r.code as string));
  const vals = [...new Set(fd.getAll("preferred_methods").filter((v): v is string => typeof v === "string" && valid.has(v)))];
  await q("update business set preferred_methods = $2, updated_at = now() where id = $1", [bid, JSON.stringify(vals)]);
  revalidatePath(`/customers/${bid}`);
  redirect(`/customers/${bid}#arrangements`);
}
