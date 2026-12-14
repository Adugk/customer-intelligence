// Sample records: at least one example of every status, outcome and choice in the app.
// - Everything is named "Sample – …", has its own codes (BUS-S01, ORD-S01…) so real numbering is not used up,
//   and uses phone numbers that can't exist and @example.com addresses.
// - The ids of the top records are kept in app_setting "samples", so removing them never touches real records.
// - Statuses that the app works out itself (customer stage, order and supplier-order status) are built from the
//   facts behind them, so opening or editing a sample doesn't make its status jump.
import { randomUUID } from "node:crypto";
import type { QueryFn } from "./db";
import { addDays, todayISO } from "./format";
import { OPT } from "./options";

export const SAMPLE_PREFIX = "Sample – ";

type Rec = Record<string, unknown> & { id: string };
export type SampleIds = { business: string[]; supplier: string[]; product: string[]; sourcing_case: string[]; buying_group: string[]; exchange_rate: string[]; loaded_on: string };

/** Parents before children. */
const TABLE_ORDER = [
  "exchange_rate", "product", "business", "business_interest", "branch", "contact", "purchasing_profile",
  "supplier", "supplier_contact", "supplier_offer", "supplier_price",
  "product_requirement", "requirement_variant", "current_source", "sourcing_problem", "buying_condition",
  "opportunity", "opportunity_line", "opportunity_stage_history", "interaction", "interaction_contact", "interaction_requirement",
  "exclusivity_agreement", "supply_agreement", "sourcing_case", "sourcing_request", "request_status_history",
  "supplier_quote", "supplier_quote_line", "customer_quote", "customer_quote_line", "customer_order", "customer_order_line", "order_status_history",
  "purchase_order", "purchase_order_line", "purchase_allocation", "goods_receipt", "receipt_line", "payment", "expense", "expense_allocation",
  "buying_group", "buying_group_member", "follow_up", "value_history",
];

const CODES: Record<string, string> = {
  business: "BUS", contact: "CON", product: "PRD", product_requirement: "REQ", sourcing_problem: "PRB", interaction: "INT", follow_up: "FUP", opportunity: "OPP",
  buying_group: "BG", supplier: "SUP", sourcing_case: "SC", sourcing_request: "RQ", supplier_quote: "SQ", customer_quote: "CQ", customer_order: "ORD",
  purchase_order: "PO", goods_receipt: "GR", payment: "PAY", exclusivity_agreement: "EX", supply_agreement: "SA",
};
const NO_ID = new Set(["business_interest", "purchasing_profile", "interaction_contact", "interaction_requirement"]);

const AED = 42; // made-up rates, only used by the samples
const USD = 155;

/** Builds every sample row in memory (nothing is written here). */
export function buildSamples(ctx: { categories: Record<string, string>; sectors: string[]; customerTypes: string[]; methods: string[] }) {
  const today = todayISO();
  const day = (n: number) => addDays(today, n);
  const at = (n: number, hour = 10) => `${day(n)}T${String(hour).padStart(2, "0")}:00:00+03:00`;
  const rows = new Map<string, Rec[]>(TABLE_ORDER.map((t) => [t, []]));
  const add = (table: string, rec: Record<string, unknown>): Rec => {
    const list = rows.get(table)!;
    const full = { id: randomUUID(), ...rec } as Rec;
    if (CODES[table]) full.code = `${CODES[table]}-S${String(list.length + 1).padStart(2, "0")}`;
    list.push(full);
    return full;
  };
  // Walks through a list of choices, one step per call, so every choice gets used.
  const turns = new Map<string, number>();
  const turn = (name: string, list: readonly string[]): string => {
    const i = turns.get(name) ?? 0;
    turns.set(name, i + 1);
    return list[i % list.length];
  };
  const next = (key: keyof typeof OPT, where = "") => turn(`${key}:${where}`, OPT[key] as readonly string[]);
  const some = (key: keyof typeof OPT, n: number, where = "") => [...new Set(Array.from({ length: n }, () => next(key, where)))];
  const cat = (name: string) => ctx.categories[name] ?? null;
  const BASES = ["confirmed", "observed", "documented", "estimate", "assumption", "unknown", "not_disclosed"];
  let phoneNo = 0;
  const phone = () => `+251000000${String(++phoneNo).padStart(3, "0")}`;

  add("exchange_rate", { from_currency: "AED", to_currency: "ETB", rate: AED, rate_date: day(-400), source: "SAMPLE – not a real rate", created_at: at(-400) });
  add("exchange_rate", { from_currency: "USD", to_currency: "ETB", rate: USD, rate_date: day(-400), source: "SAMPLE – not a real rate", created_at: at(-400) });

  // ---------- products: requested and potential ----------
  const product = (name: string, category: string, unit: string, extra: Record<string, unknown> = {}) =>
    add("product", { name: SAMPLE_PREFIX + name, category_id: cat(category), standard_unit: unit, stage: "requested", requested_at: at(-60), ...extra });
  const P = {
    trimmer: product("Cordless hair trimmer", "Hair & Salon Supplies", "piece", { brand: "ExampleBrand", model_sku: "EX-T100", key_specifications: "Cordless, 2-hour battery, steel blade, 220V charger", units_per_pack: 20 }),
    sneakers: product("Men's sneakers", "Footwear", "pair", { brand: "ExampleSport", key_specifications: "Sizes 40–45, rubber sole, black and white" }),
    charger: product("USB-C fast charger 25W", "Mobile Accessories", "box", { brand: "ExampleTech", barcode_gtin: "0000000000017", key_specifications: "25W, 1 m cable, 10 in a box", units_per_pack: 10 }),
    cream: product("Vitamin C face cream 50ml", "Cosmetics & Beauty", "carton", { key_specifications: "50 ml jar, 48 in a carton, 18 months shelf life", units_per_pack: 48 }),
    paper: product("A4 copy paper 80gsm", "Stationery & Office", "pack"),
    socks: product("Cotton socks", "Clothing & Apparel", "dozen"),
    coffee: product("Roasted coffee", "Food & Beverage", "kg"),
    oil: product("Engine oil 5W-30", "Auto Parts", "litre"),
    cable: product("Electrical cable 2.5mm", "Hardware & Tools", "metre"),
    pots: product("Cooking pot set, 7 pieces", "Household", "set", { key_specifications: "Stainless steel, glass lids" }),
    phone: product("Wireless earphones", "Electronics", "piece"),
  };
  product("Mini portable blender", "Home Appliances", "piece", { stage: "potential", requested_at: null, potential_reason: "Very popular on TikTok and easy to carry", seen_where: "TikTok", reference_link: "https://example.com/blender", est_cost: 28, est_cost_currency: "AED", est_sell_price: 2200 });
  product("Baby night light", "Baby & Children", "piece", { stage: "potential", requested_at: null, potential_reason: "Seen in two shops in Dubai, not yet in Merkato", seen_where: "Dubai, Deira", est_cost: 4, est_cost_currency: "USD", est_sell_price: 1100 });
  product("Yoga mat (only an idea, no prices yet)", "Sports & Outdoor", "piece", { stage: "potential", requested_at: null });

  // ---------- customers ----------
  type Biz = { b: Rec; c: Rec };
  const customer = (name: string, o: { days?: number; phone?: boolean; contact?: string; contactExtra?: Record<string, unknown>; branches?: number; interests?: string[] } & Record<string, unknown> = {}): Biz => {
    const { days = 60, contact = "Contact person", contactExtra = {}, branches = 1, interests = [], ...rest } = o;
    const b = add("business", {
      trading_name: SAMPLE_PREFIX + name,
      customer_kind: "business", customer_type: turn("ctype", ctx.customerTypes), customer_type_basis: turn("ctb", ["confirmed", "assumption"]),
      business_type: next("businessType"), sectors: [turn("sector", ctx.sectors), turn("sector", ctx.sectors)],
      customer_segment: [next("customerSegment")], price_positioning: next("pricePositioning"), sales_channels: some("salesChannels", 2),
      staff_size_band: next("staffSize"), years_operating_band: next("yearsOperating"), acquisition_source: next("acquisitionSource"),
      sourcing_status: next("sourcingStatus"), sourcing_status_basis: turn("ssb", BASES), sourcing_status_verified_at: day(-20),
      preferred_methods: [turn("pm", ctx.methods)], relationship_stage: "prospect",
      notes: "This is a sample customer. It isn't a real business.", created_at: at(-days), updated_at: at(-Math.min(days, 3)), ...rest,
    });
    for (const i of interests) if (cat(i)) add("business_interest", { business_id: b.id, category_id: cat(i) });
    let main: Rec | null = null;
    for (let i = 0; i < branches; i++) {
      const br = add("branch", {
        business_id: b.id, branch_label: i ? `Branch ${i + 1}` : "Main shop", is_main: i === 0, city: i === 2 ? "Adama" : "Addis Ababa",
        sub_city: i === 2 ? null : next("subCity"), area: i === 2 ? null : next("areaSuggestions"), directions: i ? null : "Sample address, 2nd floor, shop 214", branch_phone: phone(), opening_hours: "Mon–Sat 8:30–18:30",
      });
      main ??= br;
    }
    const c = add("contact", {
      business_id: b.id, branch_id: main?.id ?? null, name: contact, is_primary: true, job_title: "Owner", phone_primary: phone(), email: `sample${phoneNo}@example.com`,
      decision_roles: [next("decisionRoles")], purchasing_authority: next("purchasingAuthority"), payment_authority: next("paymentAuthority"), authority_basis: "confirmed", authority_verified_at: day(-20),
      preferred_channel: next("channel", "contact"), language_preference: next("language"), contact_permission: "allowed_all", permission_recorded_at: day(-20), ...contactExtra,
    });
    return { b, c };
  };
  const talk = (who: { b?: Rec; s?: Rec; c?: Rec; req?: Rec; opp?: Rec }, n: number, summary: string, o: Record<string, unknown> = {}) => {
    const i = add("interaction", {
      business_id: who.b?.id ?? null, supplier_id: who.s?.id ?? null, opportunity_id: who.opp?.id ?? null, occurred_at: at(n, 11), created_at: at(n, 12),
      channel: who.s ? next("supplierChannel") : next("interactionChannel"), initiated_by: next("initiatedBy"), purpose: who.s ? next("supplierPurpose") : next("purpose"), summary, outcome: next("outcome"), ...o,
    });
    if (who.c) add("interaction_contact", { interaction_id: i.id, contact_id: who.c.id });
    if (who.req) add("interaction_requirement", { interaction_id: i.id, requirement_id: who.req.id });
    return i;
  };
  const followUp = (who: { b?: Rec; s?: Rec; c?: Rec; req?: Rec; rq?: Rec }, due: number, purpose: string, o: Record<string, unknown> = {}) =>
    add("follow_up", {
      business_id: who.b?.id ?? null, supplier_id: who.s?.id ?? null, contact_id: who.c?.id ?? null, requirement_id: who.req?.id ?? null, sourcing_request_id: who.rq?.id ?? null,
      due_date: day(due), action_type: next("followUpAction"), purpose, status: "open", origin: next("followUpOrigin"), created_at: at(Math.min(due, 0) - 3), ...o,
    });

  const prospect = customer("Lemlem Boutique (prospect, not contacted yet)", { days: 2, contact: "Lemlem", interests: ["Clothing & Apparel", "Footwear"], contactExtra: { contact_permission: "not_asked", permission_recorded_at: null, purchasing_authority: "unknown", payment_authority: "unknown", authority_basis: null } });
  const contacted = customer("Abel Stationery (contacted once)", { days: 10, contact: "Abel", relationship_stage: "contacted", interests: ["Stationery & Office"] });
  const discovery = customer("Hana Mini Market (learning their needs)", { days: 25, contact: "Hana", relationship_stage: "in_discovery", branches: 2, interests: ["Household"] });
  const qualified = customer("Selam Beauty Salon (ready to buy)", { days: 45, contact: "Selam", relationship_stage: "qualified", interests: ["Hair & Salon Supplies"], contactExtra: { purchasing_authority: "final", payment_authority: "final", decision_roles: ["owner", "purchasing_decision_maker"] } });
  const active = customer("Kidus Electronics (deals in progress)", { days: 70, contact: "Kidus", relationship_stage: "active_opportunity", branches: 3, interests: ["Electronics", "Mobile Accessories"] });
  const firstOrder = customer("Meron Shoes (bought once)", { days: 110, contact: "Meron", relationship_stage: "first_order_customer", interests: ["Footwear"] });
  const repeat = customer("Tigist Cosmetics Wholesale (buys again and again)", { days: 200, contact: "Tigist", relationship_stage: "repeat_customer", branches: 2, interests: ["Cosmetics & Beauty"], rel_categories: true, rel_recurring: true, rel_imported: true, rel_stock: true, referred_by_business_id: null });
  const dormant = customer("Yonas Hardware (gone quiet)", { days: 300, contact: "Yonas", relationship_stage: "dormant", stage_override: "dormant", stage_override_reason: "No answer for 3 months" });
  const optedOut = customer("Sara Trading (asked us not to contact them)", { days: 90, contact: "Sara", relationship_stage: "do_not_contact", stage_override: "do_not_contact", stage_override_reason: "Asked us to stop calling", contactExtra: { contact_permission: "asked_not_to_contact", opt_out_reason: "Doesn't want sales calls" } });
  const strict = customer("Private Importer PLC (strictly private)", { days: 80, contact: "Private contact", relationship_stage: "in_discovery", confidentiality_level: "strict", contactExtra: { contact_permission: "allowed_specific_channels", permitted_channels: ["telegram", "email"] } });
  const quiet = customer("Bole Gym (don't say they buy from us)", { days: 50, contact: "Dawit", relationship_stage: "in_discovery", confidentiality_level: "do_not_disclose_relationship" });
  const person = customer("Almaz (person buying for herself)", { days: 15, contact: "Almaz", customer_kind: "individual", customer_type: "individual_consumer", customer_type_basis: "confirmed", business_type: null, relationship_stage: "contacted", contactExtra: { job_title: null } });
  const person2 = customer("Biruk (person, first contact by Telegram)", { days: 4, contact: "Biruk", customer_kind: "individual", customer_type: "individual_consumer", customer_type_basis: "confirmed", business_type: null, relationship_stage: "contacted", contactExtra: { job_title: null } });
  customer("Old Corner Shop (archived)", { days: 320, contact: "Former owner", archived_at: at(-30) });
  const merged = customer("Tigist Cosmetics (duplicate, merged)", { days: 150, contact: "Tigist", archived_at: at(-100) });
  OPT.notAFitReason.forEach((r, i) =>
    customer(`Not a fit ${i + 1}`, { days: 120 + i, contact: "Shop owner", relationship_stage: "not_a_fit", stage_override: "not_a_fit", stage_override_reason: "Example of this reason", not_a_fit_reason: r }),
  );
  // More than one person at a customer, each with a different say in buying.
  OPT.purchasingAuthority.forEach((a, i) =>
    add("contact", {
      business_id: active.b.id, name: ["Ruth (final say)", "Henok (shared say)", "Eden (gives advice)", "Samuel (no say)", "Liya (role unknown)"][i] ?? `Person ${i + 1}`, phone_primary: phone(), job_title: "Staff", is_primary: false,
      decision_roles: [next("decisionRoles")], purchasing_authority: a, payment_authority: next("paymentAuthority"), authority_basis: BASES[i % BASES.length], authority_verified_at: day(-15),
      preferred_channel: next("channel", "contact"), language_preference: next("language"), contact_permission: OPT.contactPermission[i % OPT.contactPermission.length], permitted_channels: i % OPT.contactPermission.length === 1 ? ["call"] : [],
    }),
  );
  // How they buy.
  [discovery, qualified, active, firstOrder, repeat, quiet, strict, dormant].forEach(({ b }, i) =>
    add("purchasing_profile", {
      business_id: b.id, restock_process: "The owner checks the shelves and calls the supplier", source_types_used: some("sourceType", 2, "profile"), imports_directly: next("importsDirectly"), restock_trigger: [next("restockTrigger")],
      typical_purchase_value_band: next("purchaseValueBand"), payment_methods_used: some("paymentMethods", 2), payment_timing: next("paymentTiming"), credit_days_expected: i % 2 ? 30 : null, goods_receipt_method: [next("goodsReceipt")],
      expected_lead_time_days: 14 + i * 3, needs_formal_receipt: next("formalReceipt"), purchasing_constraints: [next("constraints")], basis: b === strict.b || b === dormant.b ? null : BASES[i % 4], verified_at: day(-25),
    }),
  );

  // ---------- what customers need (demand) ----------
  const need = (who: Biz, p: Rec | null, text: string, status: string, o: Record<string, unknown> = {}) => {
    const basis = turn("needBasis", BASES);
    return add("product_requirement", {
      business_id: who.b.id, product_id: p?.id ?? null, category_id: p?.category_id ?? null, customer_description: text, demand_status: status,
      brand_requirement: next("brandRequirement"), condition_required: next("condition", "need"), authenticity_required: next("authenticity"),
      purchase_pattern: next("purchasePattern"), qty_per_order: 50, unit: next("unit", "need"), order_interval_value: 1, order_interval_unit: next("intervalUnit"), pattern_basis: basis, pattern_verified_at: day(-20),
      current_unit_price: 1500, price_currency: "ETB", price_per_unit: "piece", price_includes_vat: next("yesNoUnknown", "vat"), price_includes_delivery: next("yesNoUnknown", "delivery"), target_price: 1350, price_basis: basis, price_verified_at: day(-20),
      current_stock_status: next("stockStatus"), stockout_frequency: next("stockoutFrequency"), typical_stockout_duration: next("stockoutDuration"), stockout_consequences: [next("stockoutConsequences")], stock_basis: basis, stock_verified_at: day(-10),
      customer_urgency: next("urgency", "need"), willingness_to_test: next("willingness"), willingness_basis: basis, willingness_verified_at: day(-20), created_at: at(-40), ...o,
    });
  };
  const strong = { pattern_basis: "confirmed", price_basis: "confirmed", stock_basis: "observed", next_basis: "confirmed", willingness_basis: "confirmed" };
  const nTop = need(qualified, P.trimmer, "Hair trimmers for the salon and for resale", "qualified", { ...strong, purchase_pattern: "recurring", qty_per_order: 100, unit: "piece", order_interval_unit: "month", current_unit_price: 6000, max_acceptable_price: 6200, next_purchase_date: day(20), next_purchase_date_precision: "exact_date", next_purchase_qty: 100, willingness_to_test: "agreed_to_trial_order" });
  const nGood = need(active, P.charger, "Fast phone chargers", "specified", { ...strong, purchase_pattern: "recurring", qty_per_order: 40, unit: "box", order_interval_unit: "month", current_unit_price: 4200, next_purchase_date: day(45), next_purchase_date_precision: "within_month", willingness_to_test: "agreed_to_sample" });
  const nEarly = need(discovery, P.pots, "Cooking pot sets for the holidays", "interested", { purchase_pattern: "seasonal", seasonality_months: [...OPT.months], seasonality_note: "Sells best before Genna and Fasika", pattern_basis: "estimate", price_basis: "estimate", next_purchase_date: day(80), next_purchase_date_precision: "within_quarter", next_basis: "estimate" });
  need(quiet, null, "Something for gym members, not sure what", "mentioned", { qty_per_order: null, order_interval_value: null, order_interval_unit: null, current_unit_price: null, willingness_to_test: "not_asked", purchase_pattern: "unknown" });
  need(firstOrder, P.sneakers, "Children's shoes (already well supplied)", "well_served", { willingness_to_test: "not_willing" });
  const nRepeat = need(repeat, P.cream, "Face cream, every month", "qualified", { ...strong, purchase_pattern: "recurring", qty_per_order: 30, unit: "carton", order_interval_unit: "month", current_unit_price: 24000, last_purchase_date: day(-25), last_purchase_qty: 30, willingness_to_test: "agreed_to_trial_order" });
  const nStale = need(active, P.phone, "Wireless earphones (old information to check again)", "interested", { pattern_verified_at: day(-150), price_verified_at: day(-90), stock_verified_at: day(-60), current_stock_status: "low", next_purchase_date: day(-12), next_purchase_date_precision: "exact_date", purchase_pattern: "project_or_one_off" });
  need(discovery, P.coffee, "Coffee, price known only in US dollars", "interested", { price_currency: "USD", current_unit_price: 9 });
  need(discovery, P.paper, "Paper, price in dirhams", "interested", { price_currency: "AED", current_unit_price: 12 });
  need(quiet, P.socks, "Socks, price in another currency", "interested", { price_currency: "other", current_unit_price: 3 });
  need(strict, P.oil, "Engine oil in drums (strictly private customer)", "interested");
  const nGroupA = need(firstOrder, P.trimmer, "A few trimmers, if the price is good", "interested", { ...strong, qty_per_order: 10 });
  const nGroupB = need(repeat, P.trimmer, "Trimmers to sell next to the cosmetics", "specified", { ...strong, qty_per_order: 60 });
  need(qualified, P.cable, "Archived product need", "mentioned", { archived_at: at(-5) });
  OPT.notPursuingReason.forEach((r) => need(dormant, null, "A product we decided not to work on", "not_pursuing", { not_pursuing_reason: r, not_pursuing_note: "Example of this reason" }));
  add("requirement_variant", { requirement_id: nTop.id, variant_label: "Black", colour: "Black", share_pct: 70 });
  add("requirement_variant", { requirement_id: nTop.id, variant_label: "Gold", colour: "Gold", share_pct: 30 });
  add("requirement_variant", { requirement_id: nGroupA.id, variant_label: "Size S", size: "S" });
  add("value_history", { entity_type: "product_requirement", entity_id: nTop.id, field_group: "price", old_values: { current_unit_price: 5500 }, new_values: { current_unit_price: 6000 }, basis: "confirmed", verified_at: day(-20), changed_at: at(-20) });

  const needs = [nTop, nGood, nEarly, nRepeat, nStale, nGroupB];
  const bizOf = (n: Rec) => n.business_id as string;
  // Each kind of problem, source and buying condition, spread over the active needs.
  OPT.problemCategory.forEach((category, i) => {
    const n = needs[i % needs.length];
    const status = OPT.problemStatus[i % OPT.problemStatus.length];
    add("sourcing_problem", {
      business_id: bizOf(n), requirement_id: n.id, category, description: "Sample problem the customer told us about", basis: next("problemBasis"), frequency: next("problemFrequency"), severity: next("severity"),
      impact_note: "They lose some sales each month", current_workaround: i % 2 ? "Buys a little in Merkato at a higher price" : null, addressable_by_us: next("addressable"), status, first_reported_at: day(-40), last_confirmed_at: day(-10),
    });
  });
  add("sourcing_problem", { business_id: qualified.b.id, requirement_id: nTop.id, category: "stockouts", description: "Runs out every month and waits two weeks for new stock", basis: "confirmed", frequency: "recurring", severity: "critical", addressable_by_us: "yes", status: "active", first_reported_at: day(-30), last_confirmed_at: day(-5) });
  const dubaiId = { id: "" };
  OPT.sourceType.forEach((source_type, i) => {
    const n = needs[i % needs.length];
    add("current_source", {
      business_id: bizOf(n), requirement_id: n.id, source_type, source_origin: next("sourceOrigin"), role: next("sourceRole"), name_disclosure: next("nameDisclosure"), supplier_name: i % 3 === 0 ? "Sample – their current supplier" : null,
      relationship_length: next("relationshipLength"), strengths: some("strengths", 2), satisfaction: next("satisfaction"), basis: BASES[i % BASES.length], verified_at: day(-20), supplier_id: null,
    });
  });
  OPT.conditionType.forEach((condition_type, i) => {
    const n = needs[i % needs.length];
    add("buying_condition", {
      business_id: bizOf(n), requirement_id: i % 3 ? n.id : null, condition_type, detail: "Sample condition they gave for buying from us", importance: next("importance"), our_position: next("ourPosition"), basis: BASES[i % BASES.length], verified_at: day(-20),
      exclusivity_scope: condition_type === "exclusivity" ? "Only shop in Bole" : null, threshold_value: condition_type === "delivery_speed" ? 14 : null, threshold_unit: condition_type === "delivery_speed" ? "days" : null,
    });
  });

  // ---------- deals (older records page) ----------
  const deal = (who: Biz, title: string, stage: string, commitment: string, o: Record<string, unknown> = {}, n: Rec | null = null) => {
    const d = add("opportunity", { business_id: who.b.id, title, stage, commitment_level: commitment, expected_purchase_date: day(30), created_at: at(-30), updated_at: at(-2), ...o });
    add("opportunity_stage_history", { opportunity_id: d.id, stage: "identified", commitment_level: "none", changed_at: at(-30) });
    if (stage !== "identified") add("opportunity_stage_history", { opportunity_id: d.id, stage, commitment_level: commitment, changed_at: at(-2) });
    if (n) add("opportunity_line", { opportunity_id: d.id, requirement_id: n.id, quantity: 50, unit: n.unit, expected_unit_price: n.current_unit_price ?? null });
    return d;
  };
  const OPEN = ["identified", "sourcing", "quoted", "negotiating", "reserved", "confirmed", "in_fulfilment", "delivered"];
  const openDeals = OPEN.map((s, i) => deal(active, `Chargers, batch ${i + 1}`, s, OPT.commitment[i % OPT.commitment.length], {}, nGood));
  deal(firstOrder, "First pair of sneaker orders", "closed_won", "fully_paid", { created_at: at(-100) });
  const won1 = deal(repeat, "Face cream, first order", "closed_won", "fully_paid", { created_at: at(-190) }, nRepeat);
  const won2 = deal(repeat, "Face cream, second order", "closed_won", "fully_paid", { created_at: at(-120) }, nRepeat);
  OPT.lostReason.forEach((r, i) => deal([dormant, firstOrder, repeat][i % 3], `Lost deal ${i + 1}`, "closed_lost", "none", { lost_reason: r, lost_reason_detail: "Example of this reason" }));
  deal(dormant, "Cancelled deal", "cancelled", "verbal", { notes: "Customer changed their mind" });

  // ---------- suppliers ----------
  const supplier = (name: string, status: string, o: Record<string, unknown> = {}) => {
    const ok = status === "verified";
    const s = add("supplier", {
      display_name: SAMPLE_PREFIX + name, supplier_type: next("supplierType"), country: next("supplierCountry"), city: "Dubai", address: "Sample address", email: `supplier${++phoneNo}@example.com`, phone: `+971000000${String(phoneNo).padStart(3, "0")}`, website: "https://example.com",
      categories: [turn("supSector", ctx.sectors)], currency: "AED", payment_terms: "50% before, 50% on pickup", min_order_value: 1000, typical_lead_time_days: 5, export_capable: next("yesNoUnknown", "export"), verification_status: status,
      licence_checked: ok, identity_checked: ok, address_checked: ok, authenticity_evidence: ok, bank_checked: ok, verified_at: ok ? day(-30) : null, verified_by: ok ? "Owner" : null, notes: "This is a sample supplier. It isn't a real company.", created_at: at(-120), updated_at: at(-4), ...o,
    });
    const role = next("supplierContactRole");
    add("supplier_contact", { supplier_id: s.id, name: `Sales person ${phoneNo}`, position: "Sales", role, phone: `+971000000${String(phoneNo).padStart(3, "0")}`, preferred_channel: next("supplierChannel", "contact"), is_primary: true });
    return s;
  };
  const S = {
    dubai: supplier("Deira Beauty Tools (verified)", "verified", { country: "United Arab Emirates" }),
    china: supplier("Guangzhou Footwear (verified, some limits)", "conditional", { city: "Guangzhou", currency: "USD", verification_notes: "Pay only after inspection", licence_checked: true, identity_checked: true }),
    pending: supplier("Istanbul Textile (checking now)", "pending", { city: "Istanbul", currency: "USD", licence_checked: true }),
    fresh: supplier("Mumbai Pots (not checked yet)", "unverified", { city: "Mumbai", currency: "USD" }),
    local: supplier("Merkato Wholesale (local)", "verified", { country: "Ethiopia", city: "Addis Ababa", currency: "ETB" }),
    rejected: supplier("Fake Brands Store (rejected)", "rejected", { verification_notes: "Sold copies as genuine products" }),
    inactive: supplier("Closed Trading (no longer active)", "inactive"),
    online: supplier("Online Gadgets", "unverified"),
    archived: supplier("Old Supplier (archived)", "inactive", { archived_at: at(-20) }),
  };
  dubaiId.id = S.dubai.id;
  add("supplier_contact", { supplier_id: S.dubai.id, name: "Former manager", role: "management", is_active: false, notes: "Left the company" });
  add("value_history", { entity_type: "supplier", entity_id: S.dubai.id, field_group: "verification", old_values: { verification_status: "pending" }, new_values: { verification_status: "verified" }, basis: "documented", verified_at: day(-30), changed_at: at(-30) });
  const offer = (s: Rec, p: Rec, currency: string, prices: [number, number][], o: Record<string, unknown> = {}) => {
    const f = add("supplier_offer", { supplier_id: s.id, product_id: p.id, offer_name: (p.name as string).replace(SAMPLE_PREFIX, ""), unit: p.standard_unit, condition: next("condition", "offer"), stock_status: next("offerStock"), moq: prices[0]?.[0] ?? null, lead_time_days: 5, last_checked_at: day(-6), local_delivery_charge: 50, ...o });
    for (const [min_qty, unit_price] of prices) add("supplier_price", { offer_id: f.id, min_qty, unit_price, currency, valid_from: day(-30), valid_until: day(60), source: next("priceSource"), recorded_at: at(-30) });
    return f;
  };
  const oTrim = offer(S.dubai, P.trimmer, "AED", [[10, 95], [50, 88], [200, 80]], { stock_status: "in_stock", available_qty: 600, condition: "new", warranty: "1 year" });
  add("supplier_price", { offer_id: oTrim.id, min_qty: 10, unit_price: 102, currency: "AED", valid_from: day(-120), valid_until: day(-31), source: "price_list", recorded_at: at(-120) }); // expired
  add("supplier_price", { offer_id: oTrim.id, min_qty: 10, unit_price: 99, currency: "AED", valid_from: day(30), valid_until: null, source: "supplier_quote", recorded_at: at(-1) }); // starts later
  offer(S.local, P.trimmer, "ETB", [[1, 5200]], { stock_status: "low", available_qty: 8 });
  const oShoes = offer(S.china, P.sneakers, "USD", [[100, 8], [500, 6.5]], { stock_status: "on_order", condition: "new" });
  const oCream = offer(S.dubai, P.cream, "AED", [[5, 380], [20, 350]], { stock_status: "in_stock", condition: "new" });
  const oCharger = offer(S.online, P.charger, "AED", [[10, 70]], { stock_status: "out_of_stock" });
  const oPots = offer(S.fresh, P.pots, "USD", [[20, 22]], { stock_status: "unknown" });
  for (const p of [P.paper, P.socks, P.phone]) offer(S.pending, p, "USD", [[50, 4]]);
  offer(S.inactive, P.oil, "AED", [], { is_active: false, stock_status: "out_of_stock" }); // no price, switched off

  // ---------- conversations and follow-ups ----------
  talk(contacted, -9, "Visited the shop and left our number", { purpose: "introduction", outcome: "information_gathered" });
  talk({ ...qualified, req: nTop }, -20, "Talked about trimmers: quantity, price and when they buy next", { customer_statements: "“We run out every month.”", our_observations: "Only two trimmers on the shelf", our_interpretation: "Good chance for a monthly order", customer_commitments: "Will try 100 pieces", our_commitments: "Send a quote this week", duration_minutes: 35 });
  talk({ ...strict }, -18, "First call. Wants everything kept private");
  talk({ ...person }, -14, "Asked for one pot set for her home");
  talk({ ...person2 }, -4, "Wrote to us on Telegram", { channel: "telegram" });
  talk({ ...dormant }, -95, "Called three times, no answer", { outcome: "not_reached", no_follow_up_reason: "Gone quiet" });
  talk({ ...optedOut }, -60, "Asked us not to call again", { outcome: "setback", no_follow_up_reason: "Asked us not to contact them" });
  for (let i = 0; i < 10; i++) talk({ ...active, req: i % 2 ? nGood : nStale, opp: openDeals[i % openDeals.length] }, -50 + i * 4, `Sample conversation ${i + 1} with the shop`);
  talk({ ...repeat }, -30, "Delivered and everything was fine", { purpose: "after_sales", outcome: "progressed" });
  talk({ ...firstOrder }, -70, "Happy with the first shoes", { purpose: "after_sales" });
  OPT.supplierPurpose.forEach((purpose, i) => talk({ s: [S.dubai, S.china, S.pending, S.fresh][i % 4] }, -40 + i * 3, "Sample conversation with the supplier", { purpose }));

  followUp(contacted, -4, "Call back about paper prices (late)");
  followUp(qualified, 0, "Send the trimmer quote (today)", { origin: "our_commitment", action_type: "send_quote" });
  followUp({ ...active, req: nGood }, 0, "Ask when they will next buy chargers (today)", { origin: "next_purchase_reminder", action_type: "check_purchase_timing" });
  followUp(discovery, 3, "Visit before the holidays (this week)", { due_time: "10:30" });
  followUp(strict, 5, "Write on Telegram only");
  followUp(firstOrder, 20, "Ask if they want to order again (later)");
  followUp(repeat, 12, "Plan the next monthly order");
  followUp({ s: S.pending }, 2, "Ask for a copy of their licence");
  followUp({ s: S.china }, -2, "Ask when the shoes will be ready (late)");
  OPT.followUpAction.forEach((action_type, i) => followUp(active, -20 + i, "Sample follow-up, already done", { action_type, status: "done", completed_at: at(-19 + i), origin: next("followUpOrigin") }));
  followUp(person, 6, "Put off until after the holiday", { status: "snoozed" });
  followUp(dormant, -30, "No longer needed", { status: "cancelled", completed_at: at(-30) });

  // ---------- agreements ----------
  const exclusive = OPT.exclusivityStatus.map((status, i) =>
    add("exclusivity_agreement", {
      business_id: [qualified, repeat, active, firstOrder, dormant][i % 5].b.id, product_id: [P.trimmer, P.cream, P.charger, P.sneakers, P.pots][i % 5].id, title: `${SAMPLE_PREFIX}exclusive deal (${status})`, specification: "Gold colour only",
      min_qty: 100, min_unit: "piece", min_value: i % 2 ? 200000 : null, min_currency: i % 2 ? "ETB" : null, min_period: OPT.commitPeriod[i % OPT.commitPeriod.length], start_date: day(-100), end_date: status === "ended" ? day(-10) : day(200),
      restriction: OPT.exclusivityRestriction[i % OPT.exclusivityRestriction.length], restriction_note: i % 3 ? "Bole area shops" : null, status, status_note: status === "breached" ? "Customer bought the same thing elsewhere" : null,
    }),
  );
  const supplyAgreement = (who: Biz, p: Rec, text: string, due: number | null, status: string, o: Record<string, unknown> = {}) =>
    add("supply_agreement", { business_id: who.b.id, product_id: p.id, description: text, qty: 30, unit: p.standard_unit, next_due: due == null ? null : day(due), status, use_type: "business_resale", start_date: day(-120), ...o });
  const supply = supplyAgreement(repeat, P.cream, "Face cream every month", 10, "active", { requirement_id: nRepeat.id, price_basis: "fixed_until", fixed_price: 24000, price_currency: "ETB", price_fixed_until: day(60) });
  supplyAgreement(qualified, P.trimmer, "Trimmers every 2 weeks (late)", -3, "active", { interval_unit: "week", interval_value: 2 });
  supplyAgreement(active, P.charger, "Chargers every 3 months (not due yet)", 70, "active", { interval_value: 3 });
  supplyAgreement(firstOrder, P.sneakers, "Sneakers, paused until new year", 40, "paused");
  supplyAgreement(dormant, P.pots, "Pot sets, finished", null, "ended", { end_date: day(-20) });

  // ---------- requests, supplier searches, quotes and orders ----------
  const request = (who: Biz, p: Rec, qty: number, status: string, o: Record<string, unknown> = {}, history: string[] = []) => {
    const r = add("sourcing_request", {
      business_id: who.b.id, contact_id: who.c.id, product_id: p.id, description: (p.name as string).replace(SAMPLE_PREFIX, ""), quantity: qty, unit: p.standard_unit, use_type: "business_resale", needed_by: day(30), status,
      urgency: next("urgency", "request"), channel: next("channel", "request"), purchase_method: turn("reqMethod", ctx.methods), accept_alternatives: turn("alt", ["Any good brand", "Another colour is fine"]), delivery_place: "Sample shop, Addis Ababa", created_at: at(-20), updated_at: at(-1), ...o,
    });
    const steps = [...history, status];
    steps.forEach((s, i) => add("request_status_history", { request_id: r.id, status: s, note: i === 0 ? "Request recorded" : (o.status_reason as string) ?? null, changed_at: at(-20 + i) }));
    return r;
  };
  const search = (title: string, p: Rec, status = "open", o: Record<string, unknown> = {}) => add("sourcing_case", { title: SAMPLE_PREFIX + title, product_id: p.id, status, created_at: at(-15), ...o });
  const supplierQuote = (c: Rec, s: Rec, p: Rec, f: Rec | null, qty: number, price: number, currency: string, status: string, o: Record<string, unknown> = {}) => {
    const sq = add("supplier_quote", { sourcing_case_id: c.id, supplier_id: s.id, reference: "Sample offer", received_on: day(-12), valid_until: status === "expired" ? day(-2) : day(20), currency, delivery_charge: 50, payment_terms: "50% deposit", lead_time_days: 7, status, created_at: at(-12), ...o });
    const line = add("supplier_quote_line", { quote_id: sq.id, offer_id: f?.id ?? null, product_id: p.id, description: (p.name as string).replace(SAMPLE_PREFIX, ""), qty, unit_price: price, moq: 10 });
    if (status === "chosen") { c.chosen_quote_id = sq.id; c.choice_reason = (o.decision_reason as string) ?? "Best price from a supplier we trust"; }
    return { sq, line };
  };
  type QuoteOpts = { currency?: string; cost?: number | null; costCurrency?: string; costRate?: number; sql?: Rec } & Record<string, unknown>;
  const customerQuote = (who: Biz, r: Rec, p: Rec, qty: number, price: number, status: string, o: QuoteOpts = {}) => {
    const { cost = null, costCurrency = "AED", costRate = AED, sql, ...rest } = o;
    const sent = status !== "draft";
    const decided = ["accepted", "rejected", "expired"].includes(status);
    const cq = add("customer_quote", {
      business_id: who.b.id, sourcing_request_id: r.id, currency: "ETB", valid_until: day(14), payment_terms: "50% deposit, the rest on delivery", delivery_estimate: "About 3 weeks", included: "Goods and delivery to your shop", exclusions: "Changes in customs rules", status,
      cost_currency: cost == null ? null : costCurrency, cost_rate_to_quote: cost == null ? null : costRate, sent_at: sent ? at(-8) : null, decided_at: decided ? at(-6) : null, created_at: at(-9), updated_at: at(-6), purchase_method: r.purchase_method, ...rest,
    });
    add("customer_quote_line", { quote_id: cq.id, request_id: r.id, product_id: p.id, supplier_quote_line_id: sql?.id ?? null, description: r.description, qty, unit_price: price, est_unit_cost: cost });
    return cq;
  };

  // Requests that haven't reached a quote.
  request(contacted, P.paper, 100, "new", { channel: "call" });
  request(person, P.pots, 1, "needs_details", { use_type: "unsure", needed_by: null });
  request(person2, P.phone, 2, "new", { use_type: "personal", target_price: 2500, target_currency: "ETB" });
  const rReady = request(discovery, P.pots, 25, "ready", { use_type: "business_resale", exclusivity_id: null }, ["new"]);
  request(quiet, P.socks, 10, "ready", { use_type: "business_own_use" }, ["needs_details"]);
  request(dormant, P.cable, 500, "declined", { status_reason: "We can't find this at a fair price" }, ["new"]);
  request(optedOut, P.oil, 40, "cancelled", { status_reason: "The customer changed their mind" }, ["new"]);
  const cFind = search("Chargers: waiting for supplier prices", P.charger);
  request(active, P.charger, 40, "finding_suppliers", { sourcing_case_id: cFind.id, requirement_id: nGood.id, purchase_method: "fast" }, ["new", "ready"]);
  const cCompare = search("Trimmers: comparing suppliers", P.trimmer);
  request(firstOrder, P.trimmer, 30, "finding_suppliers", { sourcing_case_id: cCompare.id }, ["ready"]);
  supplierQuote(cCompare, S.dubai, P.trimmer, oTrim, 30, 95, "AED", "received");
  supplierQuote(cCompare, S.local, P.trimmer, null, 30, 5200, "ETB", "received");
  supplierQuote(cFind, S.online, P.charger, oCharger, 40, 72, "AED", "expired");
  search("Pots: search stopped", P.pots, "cancelled", { notes: "Customer no longer needs them" });

  // Quotes at every stage.
  const cQuotes = search("Pots: quotes to customers", P.pots);
  const qLine = supplierQuote(cQuotes, S.fresh, P.pots, oPots, 60, 22, "USD", "chosen").line;
  supplierQuote(cQuotes, S.pending, P.pots, null, 60, 26, "USD", "not_chosen", { decision_reason: "Too expensive" });
  const usd = { cost: 22, costCurrency: "USD", costRate: USD, sql: qLine, service_fee: 5000, transport_charge: 8000 };
  customerQuote(discovery, rReady, P.pots, 25, 5200, "draft", usd);
  rReady.sourcing_case_id = cQuotes.id;
  const rq = (who: Biz, status: string, o: Record<string, unknown> = {}) => request(who, P.pots, 20, status, { sourcing_case_id: cQuotes.id, ...o }, ["ready", "finding_suppliers"]);
  customerQuote(qualified, rq(qualified, "quote_sent"), P.pots, 20, 5200, "sent", usd);
  customerQuote(active, rq(active, "quote_sent"), P.pots, 20, 5300, "sent", { ...usd, valid_until: day(-3), uncertain: "The customer hasn't answered and the quote is past its date" });
  customerQuote(firstOrder, rq(firstOrder, "finding_suppliers"), P.pots, 20, 5900, "rejected", { ...usd, decision_note: "Said the price is too high" });
  customerQuote(quiet, rq(quiet, "finding_suppliers"), P.pots, 20, 5500, "expired", { ...usd, valid_until: day(-10) });
  const rRev = rq(repeat, "quote_sent");
  const v1 = customerQuote(repeat, rRev, P.pots, 20, 5600, "replaced", usd);
  const v2 = customerQuote(repeat, rRev, P.pots, 20, 5100, "sent", { ...usd, revision_no: 2 });

  // Orders: one helper that builds request → search → supplier quote → quote → order.
  type OrderOpts = {
    who: Biz; p: Rec; qty: number; price: number; status: string; days: number; acceptance?: string; delivered?: number; charges?: Record<string, number>; direct?: boolean;
    cost?: number; costCurrency?: string; c?: Rec; s?: Rec; f?: Rec | null; currency?: string; rate?: number; order?: Record<string, unknown>; req?: Record<string, unknown>; steps?: string[];
  };
  const order = (o: OrderOpts) => {
    const { who, p, qty, price, status, days, currency = "ETB", rate = 1, charges = {}, costCurrency = "AED" } = o;
    const reqStatus = status === "cancelled" ? "cancelled" : ["delivered", "closed"].includes(status) ? "completed" : "confirmed";
    let c: Rec | null = o.c ?? null;
    let sql: Rec | undefined;
    if (!o.direct && !c) {
      c = search(`${(p.name as string).replace(SAMPLE_PREFIX, "")} for an order (${status.replaceAll("_", " ")})`, p, ["closed", "delivered"].includes(status) ? "closed" : "open", { created_at: at(-days - 10) });
      if (o.s) sql = supplierQuote(c, o.s, p, o.f ?? null, qty, o.cost!, costCurrency, "chosen", { received_on: day(-days - 8), valid_until: day(-days + 20) }).line;
    }
    const r = request(who, p, qty, reqStatus, { sourcing_case_id: c?.id ?? null, created_at: at(-days - 12), needed_by: day(-days + 30), notes: o.direct ? "Direct order — no quote was needed" : null, ...o.req }, o.direct ? ["ready"] : ["ready", "finding_suppliers", "quote_sent"]);
    const costRate = (costCurrency === "AED" ? AED : costCurrency === "USD" ? USD : 1) / rate;
    const cq = customerQuote(who, r, p, qty, price, "accepted", {
      currency, cost: o.direct ? null : (o.cost ?? null), costCurrency, costRate, sql, sent_at: at(-days - 3), decided_at: at(-days), created_at: at(-days - 4), valid_until: day(-days + 14), decision_note: o.direct ? "Direct order — the customer ordered without a quote" : null, ...charges,
    });
    const ord = add("customer_order", {
      business_id: who.b.id, customer_quote_id: cq.id, currency, rate_to_etb: rate, status, acceptance: o.acceptance ?? "deposit", confirmed_at: at(-days), created_at: at(-days), updated_at: at(-1), purchase_method: r.purchase_method,
      delivered_on: o.delivered ? day(-Math.max(1, days - 25)) : null, ...charges, ...o.order,
    });
    const line = add("customer_order_line", { order_id: ord.id, request_id: r.id, product_id: p.id, description: r.description, qty, unit_price: price, est_unit_cost: o.direct ? null : (o.cost ?? null), delivered_qty: o.delivered ?? 0 });
    const steps = ["confirmed", ...(o.steps ?? []), ...(status === "confirmed" ? [] : [status])];
    steps.forEach((s, i) => add("order_status_history", { order_id: ord.id, status: s, note: i === 0 ? `Confirmed: ${ord.acceptance}` : s === "cancelled" ? ((o.order?.cancelled_reason as string) ?? null) : null, changed_at: at(-days + i * 2) }));
    return { ord, line, c, r };
  };
  type Ord = ReturnType<typeof order>;
  const pay = (o: { ord?: Rec; po?: Rec }, direction: "in" | "out", kind: string, amount: number, n: number, extra: Record<string, unknown> = {}) => {
    const src = (o.ord ?? o.po)!;
    return add("payment", { direction, kind, business_id: o.ord?.business_id ?? null, supplier_id: o.po?.supplier_id ?? null, order_id: o.ord?.id ?? null, po_id: o.po?.id ?? null, amount, currency: src.currency, rate_to_etb: src.rate_to_etb, method: next("paymentMethod"), reference: `SAMPLE-${amount}`, paid_on: day(n), handled_by: "Owner", created_at: at(n), ...extra });
  };
  const buy = (o: { s: Rec; p: Rec; f?: Rec | null; c: Rec | null; qty: number; price: number; currency: string; status: string; days: number; allocs?: [Ord, number][]; got?: { qty: number; damaged?: number; wrong?: number; inspection: string }[]; notes?: string }) => {
    const po = add("purchase_order", {
      supplier_id: o.s.id, sourcing_case_id: o.c?.id ?? null, supplier_quote_id: o.c?.chosen_quote_id ?? null, currency: o.currency, rate_to_etb: o.currency === "AED" ? AED : o.currency === "USD" ? USD : 1, order_date: day(-o.days), expected_date: day(-o.days + 14),
      payment_terms: "50% deposit", status: o.status, notes: o.notes ?? null, created_at: at(-o.days), updated_at: at(-1),
    });
    const pl = add("purchase_order_line", { po_id: po.id, product_id: o.p.id, offer_id: o.f?.id ?? null, description: (o.p.name as string).replace(SAMPLE_PREFIX, ""), qty: o.qty, unit_price: o.price });
    (o.allocs ?? []).forEach(([x, qty], i) => add("purchase_allocation", { po_line_id: pl.id, order_line_id: x.line.id, qty, created_at: at(-o.days, 11 + i) }));
    (o.got ?? []).forEach((g, i) => {
      const gr = add("goods_receipt", { po_id: po.id, received_on: day(-o.days + 8 + i), location: "Sample store room", received_by: "Owner", notes: g.damaged || g.wrong ? "Photos taken of the bad units" : null });
      add("receipt_line", { receipt_id: gr.id, po_line_id: pl.id, qty_received: g.qty, qty_damaged: g.damaged ?? 0, qty_wrong: g.wrong ?? 0, inspection: g.inspection, serial_batch: i ? null : "SAMPLE-BATCH-1", notes: g.damaged ? "Broken in transport" : g.wrong ? "Wrong colour" : null });
    });
    return { po, pl };
  };
  /** A cost, shared between orders. Shares are in ETB. */
  const cost = (category: string, amount: number, currency: string, to: { po?: Rec; ord?: Rec }, method: string, shares: [Ord, number][], n = -10) => {
    const rate = currency === "AED" ? AED : currency === "USD" ? USD : 1;
    const e = add("expense", { category, description: "Sample cost", amount, currency, rate_to_etb: rate, incurred_on: day(n), po_id: to.po?.id ?? null, order_id: to.ord?.id ?? null, allocation_method: method });
    const total = shares.reduce((s, x) => s + x[1], 0);
    for (const [o, w] of shares) add("expense_allocation", { expense_id: e.id, order_id: o.ord.id, amount_etb: (amount * rate * w) / total, basis: to.ord ? "This order only" : method === "manual" ? "Entered by hand" : `${method}: ${w} of ${total}` });
  };
  const shoes = { p: P.sneakers, s: S.china, f: oShoes, cost: 8, costCurrency: "USD" };
  const trim = { p: P.trimmer, s: S.dubai, f: oTrim, cost: 88, costCurrency: "AED" };
  const cream = { p: P.cream, s: S.dubai, f: oCream, cost: 350, costCurrency: "AED" };

  // 1. Confirmed in writing, nothing paid, nothing bought yet.
  order({ ...trim, who: qualified, qty: 50, price: 5200, status: "confirmed", days: 3, acceptance: "written" });
  // 2. Direct order (no quote), paid in full, not bought yet.
  const direct = order({ who: person, p: P.phone, qty: 1, price: 2400, status: "confirmed", days: 2, acceptance: "full_payment", direct: true, req: { use_type: "personal" } });
  pay(direct, "in", "full", 2400, -2);
  // 3. Buying: supplier order still a draft.
  const oDraft = order({ ...trim, who: firstOrder, qty: 20, price: 5400, status: "buying", days: 6 });
  pay(oDraft, "in", "deposit", 54000, -6);
  buy({ ...trim, c: oDraft.c, qty: 20, price: 88, currency: "AED", status: "draft", days: 5, allocs: [[oDraft, 20]] });
  // 4. Buying: supplier order sent.
  const oSent = order({ ...cream, who: repeat, qty: 10, price: 21000, status: "buying", days: 12, req: { supply_agreement_id: supply.id, requirement_id: nRepeat.id, purchase_method: "recurring" } });
  pay(oSent, "in", "deposit", 100000, -12);
  buy({ ...cream, c: oSent.c, qty: 10, price: 350, currency: "AED", status: "sent", days: 10, allocs: [[oSent, 10]] });
  // 5. Buying: supplier confirmed, we paid a deposit.
  const oConf = order({ ...shoes, who: active, qty: 120, price: 2100, status: "buying", days: 16 });
  pay(oConf, "in", "deposit", 120000, -16);
  const poConf = buy({ ...shoes, c: oConf.c, qty: 120, price: 8, currency: "USD", status: "confirmed_by_supplier", days: 14, allocs: [[oConf, 120]] });
  pay(poConf, "out", "deposit", 480, -13);
  // 6. Part of the goods arrived, some damaged.
  const oPart = order({ ...trim, who: active, qty: 60, price: 5300, status: "buying", days: 22 });
  pay(oPart, "in", "part", 150000, -20);
  buy({ ...trim, c: oPart.c, qty: 60, price: 88, currency: "AED", status: "part_received", days: 18, allocs: [[oPart, 60]], got: [{ qty: 30, damaged: 4, inspection: "partly" }] });
  // 7. Everything arrived: one supplier order shared by two customers, and a cost shared each of the four ways.
  const cShared = search("Trimmers: one purchase for two customers", P.trimmer);
  supplierQuote(cShared, S.dubai, P.trimmer, oTrim, 80, 88, "AED", "chosen");
  supplierQuote(cShared, S.local, P.trimmer, null, 80, 5200, "ETB", "not_chosen", { decision_reason: "Not enough in stock" });
  const oA = order({ ...trim, who: firstOrder, qty: 20, price: 5400, status: "received", days: 26, c: cShared, steps: ["buying"], charges: { transport_charge: 9000 }, req: { purchase_method: "group" } });
  const oB = order({ ...trim, who: repeat, qty: 60, price: 5200, status: "received", days: 26, c: cShared, steps: ["buying"], req: { purchase_method: "group" } });
  pay(oA, "in", "deposit", 58500, -26);
  pay(oB, "in", "deposit", 156000, -26);
  const poShared = buy({ ...trim, c: cShared, qty: 80, price: 88, currency: "AED", status: "received", days: 24, allocs: [[oA, 20], [oB, 60]], got: [{ qty: 82, wrong: 2, inspection: "failed" }] });
  pay(poShared, "out", "part", 5000, -20);
  cost("international_transport", 600, "AED", poShared, "quantity", [[oA, 20], [oB, 60]]);
  cost("insurance", 100, "AED", poShared, "value", [[oA, 1760], [oB, 5280]]);
  cost("consolidation", 3000, "ETB", poShared, "equal", [[oA, 1], [oB, 1]]);
  cost("inspection", 2000, "ETB", poShared, "manual", [[oA, 500], [oB, 1500]]);
  // 8. Part delivered.
  const oPd = order({ ...cream, who: qualified, qty: 20, price: 20500, status: "part_delivered", days: 33, delivered: 8, steps: ["buying", "received"], order: { delivery_note: "8 cartons delivered, 12 to go" } });
  pay(oPd, "in", "deposit", 205000, -33);
  const poPd = buy({ ...cream, c: oPd.c, qty: 20, price: 350, currency: "AED", status: "received", days: 30, allocs: [[oPd, 20]], got: [{ qty: 12, inspection: "passed" }, { qty: 8, inspection: "passed" }] });
  pay(poPd, "out", "full", 7000, -28);
  // 9. Delivered, customer still owes money, some costs not recorded yet.
  const oDel = order({ ...shoes, who: firstOrder, qty: 100, price: 2300, status: "delivered", days: 45, delivered: 100, steps: ["buying", "received"], charges: { transport_charge: 12000, duty_charge: 15000, local_delivery_charge: 2000, service_fee: 6000 }, order: { delivery_note: "All delivered to the shop" } });
  pay(oDel, "in", "deposit", 130000, -45);
  const poDel = buy({ ...shoes, c: oDel.c, qty: 100, price: 8, currency: "USD", status: "received", days: 42, allocs: [[oDel, 100]], got: [{ qty: 100, inspection: "passed" }] });
  pay(poDel, "out", "full", 800, -40);
  cost("international_transport", 70, "USD", poDel, "quantity", [[oDel, 100]]);
  // 10. Closed with a profit: everything paid and every cost recorded.
  const full = { transport_charge: 30000, duty_charge: 40000, local_delivery_charge: 5000, service_fee: 10000, other_charge: 2000 };
  const oWin = order({ ...cream, who: repeat, qty: 30, price: 24000, status: "closed", days: 80, acceptance: "deposit", delivered: 30, steps: ["buying", "received", "delivered"], charges: full, order: { costs_final: true, feedback: "Very happy, will order every month" } });
  pay(oWin, "in", "deposit", 400000, -80);
  pay(oWin, "in", "full", 407000, -54);
  const poWin = buy({ ...cream, c: oWin.c, qty: 30, price: 350, currency: "AED", status: "closed", days: 77, allocs: [[oWin, 30]], got: [{ qty: 30, inspection: "passed" }] });
  pay(poWin, "out", "deposit", 5000, -76);
  pay(poWin, "out", "full", 5500, -70);
  const used = new Set(["international_transport", "insurance", "consolidation", "inspection"]);
  cost("international_transport", 600, "AED", poWin, "quantity", [[oWin, 30]], -68);
  OPT.expenseCategory.filter((c) => !used.has(c)).forEach((c, i) => cost(c, 1500 + i * 400, "ETB", oWin, "manual", [[oWin, 1]], -65 + (i % 8)));
  // 11. Closed at a loss.
  const oLoss = order({ ...shoes, who: dormant, qty: 100, price: 1250, status: "closed", days: 130, acceptance: "full_payment", delivered: 100, steps: ["buying", "received", "delivered"], order: { costs_final: true, feedback: "Shoes were fine, delivery was late" } });
  pay(oLoss, "in", "full", 125000, -130);
  const poLoss = buy({ ...shoes, c: oLoss.c, qty: 100, price: 8, currency: "USD", status: "closed", days: 127, allocs: [[oLoss, 100]], got: [{ qty: 100, inspection: "passed" }] });
  pay(poLoss, "out", "full", 800, -125);
  cost("customs_duty", 14000, "ETB", poLoss, "quantity", [[oLoss, 100]], -110);
  // 12. Cancelled: deposit paid back except for an agreed amount.
  const oCan = order({ ...trim, who: active, qty: 10, price: 5500, status: "cancelled", days: 35, order: { cancelled_reason: "The customer found it locally", non_refundable_amount: 5000, non_refundable_reason: "Agreed search fee" } });
  pay(oCan, "in", "deposit", 27500, -35);
  pay(oCan, "out", "refund", 22500, -32);
  buy({ ...trim, c: oCan.c, qty: 10, price: 88, currency: "AED", status: "cancelled", days: 34 });
  // 13. Cancelled, and we still owe the customer a refund.
  const oOwe = order({ ...cream, who: discovery, qty: 5, price: 22000, status: "cancelled", days: 18, order: { cancelled_reason: "The supplier had no stock", non_refundable_amount: 0 } });
  pay(oOwe, "in", "deposit", 50000, -18);
  // 14. Order priced in dirhams, with a payment typed wrong and reversed.
  const oAed = order({ ...trim, who: strict, qty: 15, price: 130, status: "confirmed", days: 5, currency: "AED", rate: AED, req: { exclusivity_id: null } });
  pay(oAed, "in", "deposit", 9750, -5, { status: "reversed", note: `Reversed ${day(-4)}: typed the wrong amount` });
  pay(oAed, "in", "deposit", 975, -4);
  // 15. Bought for stock, no customer order behind it.
  buy({ ...trim, c: null, qty: 20, price: 88, currency: "AED", status: "received", days: 50, got: [{ qty: 20, inspection: "passed" }], notes: "Bought for stock: good price, sells fast" });
  // 16. A request under an exclusive agreement.
  request(repeat, P.cream, 40, "ready", { exclusivity_id: exclusive[1].id, purchase_method: "exclusive" }, ["new"]);

  // ---------- buying groups ----------
  OPT.groupStatus.forEach((status, i) => {
    const g = add("buying_group", { name: `${SAMPLE_PREFIX}Trimmer group (${status})`, product_id: P.trimmer.id, target_qty: 200, target_date: day(status === "done" ? -30 : 25), status, notes: "Several shops buying together for a better price", created_at: at(-20 - i) });
    [nTop, nGroupA, nGroupB].slice(0, i === 3 ? 1 : 3).forEach((n, j) => add("buying_group_member", { group_id: g.id, requirement_id: n.id, qty: [100, 10, 60][j], commitment: OPT.groupCommitment[j % OPT.groupCommitment.length] }));
  });

  const updates: [string, string[]][] = [
    ["update business set merged_into_business_id = $2 where id = $1", [merged.b.id, repeat.b.id]],
    ["update business set referred_by_business_id = $2 where id = $1", [prospect.b.id, repeat.b.id]],
    ["update customer_quote set revision_of_id = $2 where id = $1", [v2.id, v1.id]],
    ["update opportunity set repeat_of_opportunity_id = $2 where id = $1", [won2.id, won1.id]],
    ["update current_source set supplier_id = $2 where business_id = $1 and supplier_name is not null", [qualified.b.id, dubaiId.id]],
  ];
  const photos: { entity: string; id: string; caption: string; rgb: [number, number, number] }[] = [
    { entity: "product", id: P.trimmer.id, caption: "Sample product photo", rgb: [30, 110, 160] },
    { entity: "sourcing_request", id: rReady.id, caption: "Sample photo of what the customer wants", rgb: [160, 90, 40] },
    { entity: "business", id: qualified.b.id, caption: "Sample photo of the shop", rgb: [60, 130, 80] },
    { entity: "supplier", id: S.dubai.id, caption: "Sample photo of the supplier's licence", rgb: [120, 70, 150] },
    { entity: "customer_order", id: oWin.ord.id, caption: "Sample payment slip", rgb: [170, 60, 70] },
    { entity: "purchase_order", id: poShared.po.id, caption: "Sample photo of the wrong units", rgb: [180, 140, 40] },
    { entity: "sourcing_case", id: cCompare.id, caption: "Sample photo from a supplier", rgb: [50, 130, 140] },
  ];
  const ids = (t: string) => rows.get(t)!.map((r) => r.id);
  const saved: SampleIds = { business: ids("business"), supplier: ids("supplier"), product: ids("product"), sourcing_case: ids("sourcing_case"), buying_group: ids("buying_group"), exchange_rate: ids("exchange_rate"), loaded_on: today };
  return { rows, updates, photos, ids: saved };
}

/** Writes the rows, many at a time (one statement per table and set of columns). */
export async function insertSamples(run: QueryFn, rows: Map<string, Rec[]>) {
  for (const table of TABLE_ORDER) {
    const groups = new Map<string, Record<string, unknown>[]>();
    for (const r of rows.get(table) ?? []) {
      const rec: Record<string, unknown> = { ...r };
      if (NO_ID.has(table)) delete rec.id;
      const cols = Object.keys(rec).filter((k) => rec[k] !== undefined).sort();
      const key = cols.map((c) => `"${c}"`).join(", ");
      groups.set(key, [...(groups.get(key) ?? []), rec]);
    }
    for (const [cols, list] of groups) await run(`insert into ${table} (${cols}) select ${cols} from jsonb_populate_recordset(null::${table}, $1::jsonb)`, [JSON.stringify(list)]);
  }
}

/**
 * Removes the samples and everything attached to them. Real records stay: a sample product that a real customer,
 * supplier or group now uses is kept, and so is a supplier search that a real customer's request is part of.
 * Returns the photo files to delete afterwards.
 */
export async function deleteSamples(run: QueryFn, s: SampleIds): Promise<string[]> {
  const list = async (sql: string, params: unknown[]) => (await run(sql, params)).map((r) => r.id as string);
  const B = s.business, S = s.supplier;
  const requests = await list("select id from sourcing_request where business_id = any($1::uuid[])", [B]);
  const cases = await list(
    `select c.id from sourcing_case c where (c.id = any($1::uuid[]) or exists (select 1 from sourcing_request r where r.sourcing_case_id = c.id and r.business_id = any($2::uuid[])))
       and not exists (select 1 from sourcing_request r where r.sourcing_case_id = c.id and r.business_id <> all($2::uuid[]))`,
    [s.sourcing_case, B],
  );
  const orders = await list("select id from customer_order where business_id = any($1::uuid[])", [B]);
  const pos = await list("select id from purchase_order where supplier_id = any($1::uuid[]) or sourcing_case_id = any($2::uuid[])", [S, cases]);
  const needs = await list("select id from product_requirement where business_id = any($1::uuid[])", [B]);
  await run("delete from payment where order_id = any($1::uuid[]) or po_id = any($2::uuid[]) or business_id = any($3::uuid[]) or supplier_id = any($4::uuid[])", [orders, pos, B, S]);
  await run("delete from expense where order_id = any($1::uuid[]) or po_id = any($2::uuid[])", [orders, pos]);
  await run("delete from customer_order where id = any($1::uuid[])", [orders]);
  await run("delete from purchase_order where id = any($1::uuid[])", [pos]);
  await run("delete from supplier_quote where supplier_id = any($1::uuid[]) or sourcing_case_id = any($2::uuid[])", [S, cases]);
  await run("delete from sourcing_case where id = any($1::uuid[])", [cases]);
  await run("delete from business where id = any($1::uuid[])", [B]);
  await run("delete from supplier where id = any($1::uuid[])", [S]);
  await run("delete from buying_group g where (g.id = any($1::uuid[]) or g.product_id = any($2::uuid[])) and not exists (select 1 from buying_group_member m where m.group_id = g.id)", [s.buying_group, s.product]);
  const products = await list(
    `delete from product p where p.id = any($1::uuid[])
       and not exists (select 1 from product_requirement x where x.product_id = p.id) and not exists (select 1 from sourcing_request x where x.product_id = p.id)
       and not exists (select 1 from supplier_offer x where x.product_id = p.id) and not exists (select 1 from buying_group x where x.product_id = p.id)
       and not exists (select 1 from customer_order_line x where x.product_id = p.id) and not exists (select 1 from purchase_order_line x where x.product_id = p.id)
     returning id`,
    [s.product],
  );
  await run("delete from exchange_rate where id = any($1::uuid[])", [s.exchange_rate]);
  const gone = [...B, ...S, ...products, ...cases, ...orders, ...pos, ...requests, ...needs];
  await run("delete from value_history where entity_id = any($1::uuid[])", [gone]);
  const photos = await run("delete from photo where entity_id = any($1::uuid[]) returning storage_key, thumb_key", [gone]);
  return photos.flatMap((p) => [p.storage_key, p.thumb_key]).filter(Boolean) as string[];
}
