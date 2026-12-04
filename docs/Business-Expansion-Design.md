# Business Expansion — Review and Proposed Structure

**Version:** 0.3 · 4 Dec 2026 — plan approved with defaults; steps A and B built and tested (migrations `006_lists_classification`, `007_purchase_methods`)
**Builds on:** [Platform-Architecture.md](Platform-Architecture.md) (phases 0–4 built and live) and [Customer-Module-Design.md](Customer-Module-Design.md).
**Rule for this round:** extend what exists. No rebuild, no second customer or product database, no separate modules that can't see each other. All database changes are additive; existing customers, product needs, suppliers, requests, quotes, orders and payments stay exactly as they are.

---

## 1. What already exists (review)

| Area | Already in the app | Table(s) |
|---|---|---|
| Customers | Business or person, business type (retailer, wholesaler…), sectors (12 fixed choices), how we found them, relationship stage (prospect → repeat customer), privacy level, merge duplicates | `business`, `contact`, `branch`, `purchasing_profile` |
| Customer buying habits | Payment methods used, payment timing, credit days expected (free-form, on the profile) | `purchasing_profile` |
| Product needs | What a customer buys or wants, recurring pattern (quantity, how often, next purchase), prices, stock-outs, demand status (mentioned → confirmed) | `product_requirement` |
| Products | Product list with category, brand, model/SKU, specifications | `product`, `product_category` |
| Buying groups | Several customers' needs for one product, each with "interested / confirmed" quantity, target quantity and date | `buying_group`, `buying_group_member` |
| Suppliers | Profile, verification checks, contacts, offers, price tiers with history, minimum order; payment / deposit / credit terms as free text | `supplier`, `supplier_offer`, `supplier_price` |
| Requests → quotes → orders | Requests with use type (personal / resale / own use), sourcing cases combining compatible requests, supplier quotes and comparison, customer prices with revisions, orders, supplier orders, allocation, receiving | `sourcing_request`, `sourcing_case`, `supplier_quote`, `customer_quote`, `customer_order`, `purchase_order`, `purchase_allocation`, `goods_receipt` |
| Money | Actual payments in and out (amount, currency, rate, method, reference, status, reversal), shared costs, exchange rates, who owes what | `payment`, `expense`, `exchange_rate` |
| Logistics | **Designed, not built**: packages, shipments, passenger baggage trips, travellers, transport rates, compliance checks, incidents (Platform-Architecture §4.4 and §6) | — |
| Settings | Owner-editable values (score bands) | `app_setting` |

**Things that are fixed in code today and must become editable:** customer sectors, business types, payment methods, purchase methods (don't exist yet), service-provider types (don't exist yet).

---

## 2. Each request mapped: extend, add or keep

| # | Your request | Decision | How |
|---|---|---|---|
| 1 | Customer type (individual consumer / small retailer / larger trader / other) | **Extend** `business` | New field *Customer type*, editable list. Existing customers get a suggested type (see §4.1), marked "our guess" for you to confirm. Old "business type" is kept as an optional detail. |
| 1 | Broad, editable sectors, more than one per customer, custom entries | **Extend** | Sectors move from fixed code to an editable list with your 21 starting sectors. A customer can have several. "Other" lets you type a new sector, which you can later promote to the list — no forcing into an unrelated one. |
| 1 | Product interests | **Reuse** product categories | Customers link to one or more product categories (already editable). Product needs keep working as before. |
| 2 | Five purchase methods, chosen per request / opportunity / quote / order | **Add** a field on each | *Purchase method* on request, wholesale opportunity, customer price and order. The price copies it from the request and the order from the price, so you enter it once. The customer profile only stores *preferred* methods. |
| 2 | Exclusive purchasing details | **Add** `exclusivity_agreement` | Agreed product/spec, minimum commitment, start/end, customer or territory restriction, status. Linked to the customer, product and the requests/orders under it. Sourcing cases already respect exclusivity; they will check this record. |
| 2 | Recurring supply | **Add** `supply_agreement`, built on product needs | Quantity per delivery, how often, next due date, price basis, status. "Make this month's request" creates the next request in one tap — no retyping. |
| 3 | Wholesale opportunity board | **Extend** buying groups | Buying groups become *Wholesale opportunities* with the extra fields you listed. Members can come from product needs, wishlist items, requests or orders. Commitment levels: **interested → reserved → confirmed → paid**, shown in separate columns; only confirmed and paid count towards the target. |
| 4A | Demand-based product cards | **Extend** `product` | A product card is the product record plus pictures, with its requests, prices, orders and suppliers pulled in automatically. No copy of the data. |
| 4B | Discovered product cards | **Extend** `product` | Same product table, with *Origin: discovered* and research fields (source, research notes, possible customer sectors, landed-cost estimate). Supplier prices and minimum order come from the existing supplier offers and price tiers. |
| 4 | Never mix discovered and ordered | **Derived label** | Each card shows one clear stage, worked out from real records: *Market opportunity* (no customer yet) → *Customer wants it* → *Price sent* → *Ordered*. You can't set "Ordered" by hand. |
| 5 | Supplier and customer payment terms, override per quote/order | **Add** `payment_terms` | One shared structure (methods, currency, deposit %, balance condition, full/part payment, credit days, deadline, notes) used by customer profile, supplier profile, customer price, order and supplier order. A new price or order starts from the profile's terms; you change them only for that deal. The current free-text supplier terms are kept and shown. |
| 5 | Actual payments, balance, status | **Keep** | Already built. Agreed terms and actual payments stay on separate cards with different titles, and the order shows "agreed: 30% deposit" next to "paid: 20,000 of 50,000". |
| 5 | Editable payment methods | **Extend** | Payment methods move to the editable list. |
| 6 | Passenger baggage logistics | **Build the existing §6 design**, plus service providers | Packages and shipments shared by both routes; a passenger trip is a shipment with route *Passenger — personal use*, so nothing is entered twice. Commercial freight is the other route type. All hard rules in §6.3 (commercial goods blocked, sign-off before dispatch, weight within allowance, no splitting, honest values) are kept. Rates are rows you enter; nothing is hardcoded. |
| 6 | Passengers, handlers, logistics providers | **Add** `service_provider` | One list of people and companies who move goods (passenger, courier, freight forwarder, Dubai handler, Addis receiver, delivery person…), type list editable. Passenger records hold only name, phone, consent and notes — no passport or ID numbers. |
| 7A | Product wishlist | **Extend** product needs | A wishlist item *is* a product need with status "wishlist". We add priority, needed-by date, location, budget and pictures. Searching and filtering use the existing Demand screen. Similar wishes are grouped and offered as a possible wholesale opportunity. |
| 7B | Prospect list | **Extend** customers | A new first stage *To approach* before *Prospect / contacted*, and a Prospects screen with sector, product interests, contact details and next follow-up. Turning a prospect into a customer is a stage change — same record, no copy. |
| 8 | Everything connected | **Design rule** | See §3. Every new record points at existing ones; no second customer, product or payment list. |

**Kept unchanged:** login and two-step sign-in, customer profile layout, product needs, scoring, follow-ups, suppliers' verification, requests → quotes → orders → payments logic, backup. Old "Deals" stay read-only.

---

## 3. How it all connects

```
Prospect (customer, stage "To approach") ──► Customer ──► preferred purchase methods, payment terms
                                                │
           ┌────────────── Wishlist item / product need ──┐
           │                                               │ (similar wishes grouped)
           ▼                                               ▼
     Request (purchase method, use type) ──────► Wholesale opportunity ◄── Discovered product card
           │                                     (interested/reserved/       (supplier offer, tiers, MOQ)
           ▼                                      confirmed/paid members)
     Sourcing case ──► Supplier quotes ──► chosen supplier (payment terms)
           │
           ▼
     Customer price (method + payment terms copied, editable) ──► Order ──► Payments (actual)
                                                                   │
                                                 Supplier order ◄──┘──► Package ──► Shipment
                                                                                    ├─ Commercial freight
                                                                                    └─ Passenger trip (personal use only,
                                                                                       compliance sign-off) ──► Delivery
     Product card (one per product) shows: requests, wishes, opportunities, prices, orders, suppliers
     Exclusivity agreement / Supply agreement ── linked to customer + product + requests/orders
```

**No duplicate entry:** each step pre-fills from the one before (request → price → order → package), and a product, customer or supplier is always picked from its list, never retyped.

---

## 4. Data changes (all additive)

### 4.1 Editable lists — `list_option`
One table for every list you can manage: `list_key` (customer_type, sector, purchase_method, payment_method, provider_type), `code`, `label`, `description`, `sort_order`, `archived_at`. Existing stored codes keep working; archived options stay on old records but can't be chosen for new ones. Settings gets a **Lists** page to add, rename, reorder and archive.

- **Customer types:** Individual consumer, Small retailer, Larger trader, Other. Suggested starting values for existing customers: person → Individual consumer; retailer / specialist retailer / online seller → Small retailer; wholesaler / distributor / importer → Larger trader; anything else → Other. Each marked "our guess".
- **Sectors:** your 21. Existing codes map onto them (cosmetics & beauty → Beauty, skincare and cosmetics; hair & salon → Haircare; electronics + mobile accessories → Electronics and mobile accessories; household → Home and kitchen; stationery → Office supplies; auto parts → Automotive; hardware & tools → Construction materials and hardware). **Medical/pharma** and **Food & beverage** are not on your list, so they are kept as extra sectors rather than dropped.
- **Purchase methods:** Exclusive, Group purchasing, Fast sourcing, Recurring supply, Custom sourcing, each with your one-line description shown as help.
- **Payment methods:** today's list (cash, bank transfer, mobile money, cheque, card, supplier credit, other) — editable.
- **Provider types:** Passenger, Courier, Air cargo agent, Freight forwarder, Dubai handler/packer, Addis receiver, Local delivery, Customs agent, Other.

### 4.2 Customers (step A — built)
`business` + `customer_type`, `customer_type_basis`. Sectors stay in the existing `business.sectors` list (several per customer), now holding codes from the editable sector list; a typed "other" sector is added to the list straight away. Suppliers use the same sector list. `business_interest` links customers to product categories; the profile also shows categories from their product needs. `business_type` is now optional ("Kind of business"). `preferred_methods` arrives with step B.
**As built, simpler than first proposed:** no new `to_approach` stage — the existing first stage ("Not contacted yet") is the "to approach" list. The **Prospects** screen shows the three stages before "qualified" (not contacted yet / contacted / learning their needs), with filters and a quick "add someone to approach" form that records no conversation. Product categories can be added, renamed and merged in Settings → Lists.

### 4.3 Purchase methods and agreements
- `purchase_method` (+ optional note) on `sourcing_request`, `customer_quote`, `customer_order`, `buying_group`.
- **`exclusivity_agreement`:** customer, product (or written spec), brand/model/colour, minimum commitment (qty or value, per period), start, end, restriction (`this_customer_only` / `named_group` / `territory`) + description, status (`proposed`, `active`, `paused`, `ended`, `breached`), notes. Requests and orders can link to it. A warning appears if another customer requests the same product while an active exclusivity exists.
- **`supply_agreement`:** customer, product need, quantity per delivery, interval (weekly / every N weeks / monthly / custom), next due date, price basis (fixed until date / quoted each time), start, end, status. Today screen lists agreements due within 7 days.

**As built (step B):**
- The five methods are an editable list (Settings → Lists → Purchase methods). A request, price and order each carry their own method; a price copies it from the request (changeable while it is a draft) and an order copies it from the price. Old records show "not chosen". Buying groups are always "Group purchasing". No separate method note — the request's own notes are used.
- Customers have **preferred methods** (several, on the profile under "Buying arrangements"). They never fix the method of a request.
- Exclusivity: commitment is a minimum quantity *or* value per order / month / quarter / year / whole term. It is only enforced while **active and inside its dates**. The clash warning appears on another customer's request for the same linked product (or, when no product is linked, the same wording). Exclusive requests can't share a sourcing case and aren't offered as "add another customer".
- Regular supply: every N weeks or N months, with "start sourcing X days before" (default 14). The Today screen and the Agreements screen list rounds whose start date has come. **"Make this round's request"** creates the request (method Recurring supply, linked, fixed price noted if still valid) and moves the next date on by one interval.
- New screen **Agreements** (More menu) with tabs In force / Exclusivity / Recurring supply / Ended. Requests and customers can be filtered by method.

### 4.4 Wholesale opportunities (extended buying groups)
`buying_group` + `source` (several_customers / wholesale_request / supplier_moq / research / recurring), `purchase_method`, `supplier_id`, `supplier_offer_id`, `moq`, `target_qty`, `lead_time_days`, `deadline`, `est_unit_cost` + currency, `planned_sell_price` + currency, `next_action`, `next_action_date`, status (`watching`, `collecting_interest`, `reserving`, `threshold_reached`, `ordering`, `done`, `dropped`).
`buying_group_member` + optional links to `sourcing_request` and `customer_order_line`; commitment gains `reserved`; **paid** is never typed — it is worked out from that customer's order payments.
Board columns by status, each card showing: product, customers, **interested / reserved / confirmed / paid** quantities as separate numbers, progress bar towards MOQ/target using **confirmed + paid only**, price tiers from the supplier, cost vs selling price, deadline, next action.
**Suggestions panel:** "4 customers want something similar (total 37 units)" — from product needs, wishlist items and open requests that share a product (or, when no product is linked, a category plus similar wording). One tap creates the opportunity with those people as *interested*.

### 4.5 Product cards
`product` + `origin` (`customer_demand` / `discovered`), `source_type` (supplier, wholesaler, online platform, Dubai market, other) + `source_note`, `research_notes`, `potential_sectors` (list), `est_landed_cost` + currency + basis, `lead_time_days`, `card_status` (`researching`, `ready_to_offer`, `on_hold`, `dropped`), `share_token` (for a customer-safe page, see decision D2).
`product_image`: product, file, caption, sort order (needs file storage — decision D1).
The **stage label** (Market opportunity / Customer wants it / Price sent / Ordered) is calculated from linked needs, requests, prices and orders.

### 4.6 Payment terms
**`payment_terms`**: exactly one owner among customer, supplier, customer quote, customer order, purchase order. Fields: accepted methods (list), currency, `structure` (`full_advance` / `deposit_balance` / `on_delivery` / `credit` / `custom`), `deposit_pct`, `deposit_due` (on order / days after), `balance_condition` (before dispatch / on arrival / on delivery / N days after delivery), `credit_days`, `credit_limit` + currency (customers, only when you approve credit), `deadline_note`, `other_conditions`, `agreed_on`, `basis`.
Orders show **agreed terms** and **actual payments** side by side, plus "deposit due by …" reminders on the Money page.

### 4.7 Logistics (Phase 5, per Platform-Architecture §4.4 and §6, with one change)
- **`service_provider`** replaces the planned separate `traveller` table: name, type, phone, WhatsApp, company, city, consent date (required for passengers), notes, active. No passport, ID, PNR or bank details.
- `package` + `package_item` (→ order line, qty), `shipment` (route: `passenger_personal`, `courier`, `air_cargo`, `sea_freight`, `other_commercial`), `shipment_event`, `baggage_trip` (allowance, extra baggage, reserved kg, airline restrictions check, compensation), `transport_rate` (editable rates with dates — ETB 1,500/kg is only ever a row you enter), `compliance_check`, `incident` (missing, damaged, held, confiscated, delayed — with evidence and money impact), `delivery`.
- Passenger compensation is paid through the existing `payment` table (paid to the service provider), and the cost is split onto the orders by actual weight.
- The order's current "record delivery" stays for goods delivered without a shipment (e.g. bought in Addis).

---

## 5. Screens (simple first, details on request)

- **Customers:** filter by type, sector, stage, preferred method. New **Prospects** tab. Profile shows type and sectors at the top; payment terms and preferred methods sit in a folded "Buying arrangements" card.
- **Requests / prices / orders:** a *Purchase method* choice with one-line help. Choosing Exclusive or Recurring opens a short extra section. Payment terms show the profile default with "Change for this deal".
- **Opportunities (new main menu item, replaces "Demand" in the menu; Demand moves inside it):** board + suggestions + list view with filters.
- **Products:** cards with picture, stage label and filters (origin, stage, category, sector). Discovered products have a "Research" section.
- **Wishlist:** on each customer (+ Add wish) and as a filter on Demand.
- **Logistics (new main menu item):** Packages to send, Shipments (both routes, clearly labelled), Passenger trips, Providers, Rates.
- **Settings → Lists:** manage every editable list.

Advanced fields stay folded until needed, as today.

---

## 6. Build order (each step tested and put live separately, after your OK)

| Step | Content | Why first |
|---|---|---|
| A ✅ | Editable lists, customer type, sectors, product interests, prospects | Everything else uses these lists — built and tested 4 Dec 2026 |
| B ✅ | Purchase methods on request/price/order, preferred methods, exclusivity and supply agreements | Built and tested 4 Dec 2026 |
| C | Payment terms (profiles, prices, orders, supplier orders), editable payment methods | Uses lists; needed before logistics payments |
| D | Wishlist, product cards (both kinds), pictures, share page | Feeds the board |
| E | Wholesale opportunity board + suggestions | Needs B and D |
| F | Logistics: providers, packages, shipments, passenger trips, rates, compliance, incidents, delivery | Largest; builds on all above |

Each step: migration (additive) → screens → end-to-end test on a throwaway database → build → your OK → live.

---

## 7. Decisions needed from you

| # | Question | My default if you agree |
|---|---|---|
| D1 | Product pictures need file storage. | Use **Vercel Blob** (same hosting account; free allowance is enough for product photos). You'd click "Create store" once in Vercel; I connect it. Until then, cards accept picture links. |
| D2 | How to share product cards with possible customers. | A **customer-safe page per card** with a long random link you can switch off any time. It shows picture, name, specs and (optionally) your selling price — never supplier names, costs or other customers. Also a printable version for WhatsApp. |
| D3 | Existing customers' type. | Fill in the suggested type (§4.1) marked "our guess", so nothing is blank; you confirm as you visit. |
| D4 | Sectors not on your list (Medical/pharma, Food & beverage). | Keep them as extra sectors. |
| D5 | Order of work. | Steps A → F as above, each put live after you check it. |

## 8. Legal points carried over (unchanged)
- Airline allowance, customs personal-use eligibility and commercial import permission are three separate things; the app stores them separately and never infers one from another.
- Requests marked *business — to resell* (or *not sure*) can never go on a passenger trip; there is no override.
- The app records who checked eligibility, the source and the date; it does not decide what customs allows. **[VERIFY]** items stay for you to confirm with Ethiopian Customs.
