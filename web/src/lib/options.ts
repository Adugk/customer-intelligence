// Standard dropdown values (stored as codes, shown as labels).
// Definitions are in docs/Customer-Module-Design.md, section 4.

export const OPT = {
  businessType: ["retailer", "specialist_retailer", "wholesaler", "distributor", "importer", "service_business", "online_seller", "workshop_manufacturer", "institutional_buyer", "other"],
  supplierType: ["manufacturer", "authorized_distributor", "wholesaler", "retailer", "trading_company", "online_seller", "agent", "exporter", "other"],
  verification: ["unverified", "pending", "verified", "conditional", "rejected", "inactive"],
  supplierContactRole: ["sales", "ordering", "finance", "management", "other"],
  supplierChannel: ["visit", "call", "whatsapp", "telegram", "email", "website"],
  supplierPurpose: ["introduction", "price_request", "negotiation", "order", "payment", "delivery", "complaint", "relationship"],
  offerStock: ["in_stock", "low", "out_of_stock", "on_order", "unknown"],
  priceSource: ["supplier_quote", "price_list", "website", "call", "message", "visit"],
  supplierCountry: ["United Arab Emirates", "China", "Turkey", "India", "Ethiopia", "Other"],
  // requests, quotes, orders, money
  useType: ["personal", "business_resale", "business_own_use", "unsure"],
  requestStatus: ["new", "needs_details", "ready", "finding_suppliers", "quote_sent", "confirmed", "completed", "cancelled", "declined"],
  caseStatus: ["open", "closed", "cancelled"],
  supplierQuoteStatus: ["received", "chosen", "not_chosen", "expired"],
  customerQuoteStatus: ["draft", "sent", "accepted", "rejected", "expired", "replaced"],
  orderStatus: ["confirmed", "buying", "received", "part_delivered", "delivered", "closed", "cancelled"],
  acceptance: ["written", "deposit", "full_payment"],
  poStatus: ["draft", "sent", "confirmed_by_supplier", "part_received", "received", "closed", "cancelled"],
  inspection: ["passed", "partly", "failed"],
  paymentKind: ["deposit", "part", "full", "refund"],
  paymentMethod: ["cash", "bank_transfer", "mobile_money", "cheque", "card_terminal", "other"],
  expenseCategory: ["uae_delivery", "supplier_fee", "inspection", "handling", "packaging", "consolidation", "international_transport", "insurance", "customs_duty", "import_tax", "clearance", "addis_handling", "local_delivery", "payment_fee", "currency_fee", "refund_return", "other"],
  allocationMethod: ["quantity", "value", "equal", "manual"],
  customerKind: ["business", "individual"],
  exclusivityRestriction: ["this_customer_only", "named_group", "territory"],
  exclusivityStatus: ["proposed", "active", "paused", "ended", "breached"],
  commitPeriod: ["per_order", "per_month", "per_quarter", "per_year", "whole_term"],
  supplyInterval: ["week", "month"],
  supplyStatus: ["active", "paused", "ended"],
  priceBasis: ["quote_each_time", "fixed_until"],
  groupStatus: ["forming", "ordering", "done", "cancelled"],
  groupCommitment: ["interested", "confirmed"],
  customerSegment: ["consumers", "businesses", "both"],
  pricePositioning: ["budget", "mid_market", "premium", "mixed", "unknown"],
  salesChannels: ["physical_shop", "wholesale_counter", "telegram", "tiktok", "instagram", "facebook", "website_marketplace", "field_sales", "b2b_contracts"],
  staffSize: ["1-2", "3-5", "6-20", "21-50", "51+", "unknown"],
  yearsOperating: ["<1", "1-3", "3-10", "10+", "unknown"],
  acquisitionSource: ["cold_visit", "referral", "social_media", "inbound_call_message", "personal_network", "event_market", "other"],
  relationshipStage: ["prospect", "contacted", "in_discovery", "qualified", "active_opportunity", "first_order_customer", "repeat_customer", "dormant", "not_a_fit", "do_not_contact"],
  stageOverride: ["dormant", "not_a_fit", "do_not_contact"],
  sourcingStatus: ["well_served", "partially_served", "underserved", "unknown"],
  notAFitReason: ["no_recurring_demand", "products_outside_scope", "too_small", "regulated_products", "already_well_served", "trust_or_ethics_concern", "other"],
  confidentiality: ["standard", "do_not_disclose_relationship", "strict"],
  subCity: ["Addis Ketema", "Akaki Kality", "Arada", "Bole", "Gulele", "Kirkos", "Kolfe Keranio", "Lemi Kura", "Lideta", "Nifas Silk-Lafto", "Yeka"],
  areaSuggestions: ["Merkato", "Piassa", "Bole", "Mexico", "Kazanchis", "Megenagna", "Sar Bet", "CMC", "Arat Kilo", "Saris", "Gerji", "Ayat", "Lebu", "Torhailoch"],
  decisionRoles: ["owner", "purchasing_decision_maker", "payment_approver", "influencer", "gatekeeper", "staff_user", "unknown"],
  purchasingAuthority: ["final", "shared", "recommends_only", "none", "unknown"],
  paymentAuthority: ["final", "shared", "none", "unknown"],
  channel: ["visit", "call", "whatsapp", "telegram", "sms", "email"],
  language: ["amharic", "english", "afaan_oromo", "other"],
  contactPermission: ["allowed_all", "allowed_specific_channels", "asked_not_to_contact", "not_asked"],
  sourceType: ["local_wholesaler", "local_importer", "brand_distributor_ethiopia", "own_direct_import", "import_via_agent_or_traveller", "online_local", "online_international", "manufacturer_direct", "other"],
  importsDirectly: ["yes_regularly", "yes_occasionally", "no", "unknown"],
  restockTrigger: ["when_stock_runs_out", "fixed_schedule", "when_cash_available", "supplier_offer", "seasonal_peaks", "customer_orders"],
  purchaseValueBand: ["under_50k_etb", "50k_200k_etb", "200k_1m_etb", "over_1m_etb", "not_disclosed"],
  paymentMethods: ["cash", "bank_transfer", "mobile_money", "cheque", "supplier_credit", "other"],
  paymentTiming: ["full_prepayment", "deposit_then_balance", "on_delivery", "credit_terms", "mixed", "unknown"],
  goodsReceipt: ["collects_from_supplier", "supplier_delivers", "third_party_transport", "courier"],
  formalReceipt: ["vat_invoice_required", "receipt_required", "not_required", "unknown"],
  constraints: ["cash_flow", "storage_space", "forex_access", "import_permits", "customs_uncertainty", "moq_too_high", "transport", "none_known"],
  unit: ["piece", "pair", "pack", "box", "carton", "dozen", "kg", "litre", "metre", "set"],
  brandRequirement: ["exact_brand_only", "equivalent_brands_ok", "any_meeting_spec"],
  condition: ["new", "refurbished", "used", "any"],
  authenticity: ["genuine_brand_required", "generic_acceptable", "either_with_clear_labelling"],
  purchasePattern: ["recurring", "seasonal", "project_or_one_off", "unknown"],
  intervalUnit: ["day", "week", "month"],
  months: ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"],
  currency: ["ETB", "USD", "AED", "other"],
  yesNoUnknown: ["yes", "no", "unknown"],
  stockStatus: ["in_stock", "low", "out_of_stock", "unknown"],
  stockoutFrequency: ["never", "rarely", "sometimes", "often", "constantly", "unknown"],
  stockoutDuration: ["under_1_week", "1_2_weeks", "2_4_weeks", "1_3_months", "over_3_months", "unknown"],
  stockoutConsequences: ["lost_sales", "customers_go_elsewhere", "buy_locally_at_higher_price", "substitute_product", "service_disrupted", "no_real_impact"],
  datePrecision: ["exact_date", "within_month", "within_quarter"],
  urgency: ["immediate", "soon", "planned", "no_urgency"],
  demandStatus: ["mentioned", "interested", "specified", "qualified", "well_served", "not_pursuing"],
  willingness: ["not_asked", "not_willing", "open_with_conditions", "agreed_to_sample", "agreed_to_trial_order"],
  notPursuingReason: ["no_addressable_problem", "price_unachievable", "volume_too_small", "cannot_source", "regulatory", "customer_declined", "other"],
  sourceOrigin: ["addis_ababa", "elsewhere_in_ethiopia", "uae_dubai", "china", "turkey", "india", "other", "unknown"],
  sourceRole: ["main_source", "secondary_source", "occasional_backup"],
  nameDisclosure: ["disclosed", "declined", "not_asked"],
  relationshipLength: ["<1yr", "1-3yrs", "3yrs+", "unknown"],
  strengths: ["price", "reliability", "credit_terms", "quality", "speed", "range", "relationship_trust", "delivery"],
  satisfaction: ["very_satisfied", "satisfied", "mixed", "dissatisfied", "unknown"],
  problemCategory: ["availability", "stockouts", "price_level", "price_volatility", "moq_too_high", "quality", "authenticity_counterfeit", "wrong_spec_delivered", "delivery_delay", "delivery_unreliable", "communication", "payment_terms", "trust_risk", "forex_import_access", "documentation_receipts", "warranty_returns", "other"],
  problemBasis: ["confirmed", "observed", "documented", "estimate", "assumption"],
  problemFrequency: ["once", "occasional", "recurring", "constant"],
  severity: ["low", "medium", "high", "critical"],
  addressable: ["yes", "possibly", "no", "unknown"],
  problemStatus: ["active", "resolved_by_customer", "resolved_by_us", "no_longer_relevant"],
  conditionType: ["price", "quality_standard", "authenticity_proof", "consistent_availability", "delivery_speed", "delivery_to_premises", "small_orders_accepted", "payment_terms", "warranty", "return_policy", "verify_before_payment", "sample_first", "formal_receipt", "confidentiality", "exclusivity", "packaging_labelling", "other"],
  importance: ["must_have", "important", "nice_to_have"],
  ourPosition: ["can_meet", "can_partially_meet", "cannot_meet", "to_be_assessed"],
  interactionChannel: ["visit", "call", "whatsapp", "telegram", "sms", "email", "meeting_our_office", "third_party_intro"],
  initiatedBy: ["us", "customer", "referrer"],
  purpose: ["introduction", "discovery", "qualification", "follow_up", "quote_discussion", "negotiation", "order", "delivery", "after_sales", "relationship"],
  outcome: ["progressed", "information_gathered", "no_change", "setback", "not_reached"],
  followUpAction: ["call", "visit", "whatsapp", "telegram", "send_information", "send_quote", "check_purchase_timing", "request_sample_feedback", "verify_data"],
  followUpStatus: ["open", "done", "snoozed", "cancelled"],
  followUpOrigin: ["manual", "next_purchase_reminder", "stale_data", "no_response_chase", "our_commitment"],
  oppStage: ["identified", "sourcing", "quoted", "negotiating", "reserved", "confirmed", "in_fulfilment", "delivered", "closed_won", "closed_lost", "cancelled"],
  commitment: ["none", "verbal", "written", "deposit_paid", "fully_paid"],
  lostReason: ["price_too_high", "timing_missed", "spec_or_quality_mismatch", "moq_issue", "trust_not_established", "payment_terms", "incumbent_matched", "no_response", "could_not_source", "other"],
} as const;

/** Provenance basis values — see design §2.3. */
export const BASIS = ["confirmed", "observed", "documented", "estimate", "assumption", "unknown", "not_disclosed"] as const;
export type Basis = (typeof BASIS)[number] | "calculated";

export const BASIS_META: Record<string, { label: string; icon: string; cls: string; weight: number }> = {
  confirmed: { label: "Customer told us", icon: "✔", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200", weight: 1 },
  observed: { label: "We saw it", icon: "👁", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200", weight: 1 },
  documented: { label: "From a document", icon: "📄", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200", weight: 1 },
  calculated: { label: "Worked out by the app", icon: "∑", cls: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200", weight: 1 },
  estimate: { label: "Our estimate", icon: "≈", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200", weight: 0.5 },
  assumption: { label: "Our guess", icon: "?", cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200", weight: 0 },
  unknown: { label: "Customer doesn't know", icon: "—", cls: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400", weight: 0 },
  not_disclosed: { label: "Customer won't say", icon: "🔒", cls: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300", weight: 0 },
};

export function basisWeight(b: string | null | undefined): number {
  return b ? (BASIS_META[b]?.weight ?? 0) : 0;
}

const LABEL_OVERRIDES: Record<string, string> = {
  // purchase methods and agreements
  this_customer_only: "Only this customer",
  named_group: "A named group of customers",
  territory: "An area or market",
  breached: "Broken",
  per_order: "Each order",
  per_month: "Each month",
  per_quarter: "Each quarter",
  per_year: "Each year",
  whole_term: "Over the whole agreement",
  quote_each_time: "New price each time",
  fixed_until: "Fixed price until a date",
  b2b_contracts: "Contracts with other businesses",
  moq_too_high: "Supplier's minimum order is too high",
  vat_invoice_required: "VAT invoice needed",
  uae_dubai: "UAE / Dubai",
  under_50k_etb: "Under 50,000 ETB",
  "50k_200k_etb": "50,000–200,000 ETB",
  "200k_1m_etb": "200,000–1,000,000 ETB",
  over_1m_etb: "Over 1,000,000 ETB",
  under_1_week: "Under 1 week",
  "1_2_weeks": "1–2 weeks",
  "2_4_weeks": "2–4 weeks",
  "1_3_months": "1–3 months",
  over_3_months: "Over 3 months",
  rarely: "Rarely (1–2 a year)",
  sometimes: "Sometimes (about quarterly)",
  often: "Often (about monthly)",
  immediate: "Very soon (within 2 weeks)",
  soon: "Soon (within 2 months)",
  planned: "Later (planned ahead)",
  sms: "SMS",
  etb: "ETB",
  tiktok: "TikTok",
  mobile_money: "Mobile money (telebirr, M-PESA)",
  closed_won: "Won (paid in full)",
  closed_lost: "Lost",
  in_fulfilment: "Being bought and shipped",
  reserved: "Verbal yes (not paid)",
  confirmed: "Confirmed order",
  deposit_paid: "Deposit paid",
  fully_paid: "Fully paid",
  verbal: "Verbal yes only",
  written: "Written order",
  none: "Nothing yet",
  not_disclosed: "Customer won't say",
  not_asked: "Not asked yet",
  unknown: "Don't know",
  // product need status
  mentioned: "Mentioned",
  interested: "Interested",
  specified: "Details known",
  qualified: "Ready to quote",
  well_served: "Happy with current supplier",
  partially_served: "Partly happy",
  underserved: "Not happy",
  not_pursuing: "Not following up",
  // customer stage
  prospect: "Not contacted yet",
  contacted: "Contacted",
  in_discovery: "Learning their needs",
  active_opportunity: "Deal in progress",
  first_order_customer: "First-time buyer",
  repeat_customer: "Repeat buyer",
  dormant: "Inactive",
  // will they try us?
  not_willing: "No",
  open_with_conditions: "Maybe, with conditions",
  agreed_to_sample: "Will take a sample",
  agreed_to_trial_order: "Will place a trial order",
  // deal stages
  identified: "New",
  sourcing: "Finding suppliers",
  quoted: "Quote sent",
  negotiating: "Negotiating",
  // requests
  personal: "Personal / household use",
  business_resale: "Business — to resell",
  business_own_use: "Business — for own use",
  unsure: "Not sure yet",
  new: "New",
  needs_details: "Needs more details",
  ready: "Ready to find suppliers",
  finding_suppliers: "Finding suppliers",
  quote_sent: "Quote sent to customer",
  completed: "Completed",
  declined: "Declined",
  open: "Open",
  closed: "Closed",
  received: "Received",
  chosen: "Chosen",
  not_chosen: "Not chosen",
  expired: "Expired",
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  replaced: "Replaced by a newer version",
  buying: "Buying from supplier",
  part_delivered: "Partly delivered",
  confirmed_by_supplier: "Supplier confirmed",
  part_received: "Partly received",
  passed: "Passed",
  partly: "Partly OK",
  failed: "Failed",
  deposit: "Deposit",
  part: "Part payment",
  full: "Full payment",
  refund: "Refund",
  full_payment: "Paid in full",
  card_terminal: "Card",
  uae_delivery: "Delivery inside the UAE",
  supplier_fee: "Supplier's service fee",
  international_transport: "International transport",
  customs_duty: "Customs duty",
  import_tax: "Import taxes",
  clearance: "Customs clearance fees",
  addis_handling: "Handling in Addis",
  payment_fee: "Payment fees (bank, mobile money)",
  currency_fee: "Currency exchange fees",
  refund_return: "Refund / return costs",
  quantity: "Share by quantity",
  value: "Share by value",
  equal: "Split equally",
  manual: "Enter each amount yourself",
  // product groups (sectors)
  cosmetics_beauty: "Cosmetics & beauty",
  hair_salon_supplies: "Hair & salon supplies",
  clothing_apparel: "Clothing",
  stationery_office: "Stationery & office",
  hardware_tools: "Hardware & tools",
  medical_pharma: "Medical & pharmacy",
  food_beverage: "Food & drinks",
  // suppliers
  unverified: "Not checked",
  pending: "Being checked",
  verified: "Verified",
  conditional: "Approved with conditions",
  rejected: "Rejected",
  inactive: "Inactive",
  authorized_distributor: "Authorised distributor",
  trading_company: "Trading company",
  online_seller: "Online seller",
  on_order: "On order",
  supplier_quote: "Written quote from the supplier",
  price_list: "Supplier price list",
  price_request: "Asked for prices",
  complaint: "Complaint",
  forming: "Collecting customers",
  ordering: "Ordering",
  done: "Done",
  individual: "Person (personal use)",
  business: "Business",
  // business types and misc
  service_business: "Service business (salon, barber…)",
  workshop_manufacturer: "Workshop / maker",
  institutional_buyer: "Company or institution",
  inbound_call_message: "They contacted us",
  cold_visit: "We visited them",
  personal_network: "Personal contacts",
  event_market: "Event or market",
  do_not_disclose_relationship: "Don't tell others they buy from us",
  strict: "Keep fully private",
  standard: "Normal",
  import_via_agent_or_traveller: "Through an agent or traveller",
  brand_distributor_ethiopia: "Brand distributor in Ethiopia",
  own_direct_import: "They import themselves",
  must_have: "Must have",
  nice_to_have: "Nice to have",
  information_gathered: "Learned something",
  progressed: "Moved forward",
  setback: "Went backwards",
  not_reached: "Couldn't reach them",
  next_purchase_reminder: "Purchase reminder",
  our_commitment: "Our promise",
  check_purchase_timing: "Ask when they will buy",
  request_sample_feedback: "Ask about the sample",
  verify_data: "Check old information again",
  // plain words for codes that were shown as-is
  reversed: "Undone",
  whatsapp: "WhatsApp",
  email: "Email",
  retailer: "Shop (retailer)",
  specialist_retailer: "Specialist shop",
  agent: "Agent (buys for others)",
  relationship: "Keeping in touch",
  introduction: "First introduction",
  low: "Low",
  inspection: "Quality check",
  handling: "Handling (loading, storage)",
  consolidation: "Combining goods into one shipment",
  budget: "Low price",
  mid_market: "Middle price",
  premium: "High price",
  physical_shop: "Shop",
  website_marketplace: "Website or online marketplace",
  field_sales: "Sales staff who visit customers",
  referral: "Someone recommended us",
  not_a_fit: "Not a good fit",
  do_not_contact: "Do not contact",
  no_recurring_demand: "They don't buy again and again",
  products_outside_scope: "Products we don't deal in",
  regulated_products: "Products that need special permits",
  already_well_served: "Already happy with their supplier",
  trust_or_ethics_concern: "Trust or honesty concern",
  purchasing_decision_maker: "Decides what to buy",
  payment_approver: "Approves payments",
  influencer: "Has a say",
  gatekeeper: "Controls access to the owner or buyer",
  staff_user: "Staff who use the product",
  allowed_all: "Yes, any way",
  allowed_specific_channels: "Only in some ways",
  asked_not_to_contact: "Asked us not to contact them",
  afaan_oromo: "Afaan Oromo",
  local_wholesaler: "Wholesaler in Ethiopia",
  local_importer: "Importer in Ethiopia",
  online_local: "Online, inside Ethiopia",
  online_international: "Online, from abroad",
  manufacturer_direct: "Straight from the factory",
  yes_regularly: "Yes, regularly",
  yes_occasionally: "Yes, sometimes",
  when_stock_runs_out: "When stock runs out",
  fixed_schedule: "On a fixed schedule",
  when_cash_available: "When they have cash",
  supplier_offer: "When a supplier offers a deal",
  seasonal_peaks: "Before busy seasons",
  customer_orders: "When their customers order",
  supplier_credit: "Credit from the supplier",
  full_prepayment: "Pay everything before delivery",
  deposit_then_balance: "Deposit first, the rest later",
  on_delivery: "Pay on delivery",
  credit_terms: "Pay later (credit)",
  collects_from_supplier: "They collect from the supplier",
  supplier_delivers: "Supplier delivers",
  third_party_transport: "Separate transport company",
  courier: "Courier or delivery service",
  receipt_required: "Receipt needed",
  not_required: "Not needed",
  cash_flow: "Not enough cash",
  storage_space: "Not enough storage space",
  forex_access: "Getting foreign currency",
  import_permits: "Import permits",
  customs_uncertainty: "Unsure about customs",
  transport: "Transport",
  none_known: "None known",
  exact_brand_only: "This brand only",
  equivalent_brands_ok: "Similar brands are fine",
  any_meeting_spec: "Any brand, if it matches the details",
  genuine_brand_required: "Must be the genuine brand",
  generic_acceptable: "Unbranded is fine",
  either_with_clear_labelling: "Either, if clearly labelled",
  project_or_one_off: "One time only",
  seasonal: "Only in some seasons",
  exact_date: "Exact date",
  within_month: "Sometime that month",
  within_quarter: "Sometime in those 3 months",
  no_urgency: "Not urgent",
  no_addressable_problem: "No problem we can solve",
  price_unachievable: "We can't reach their price",
  volume_too_small: "Amount too small",
  cannot_source: "We can't find it",
  regulatory: "Needs permits we don't have",
  customer_declined: "Customer said no",
  addis_ababa: "Addis Ababa",
  elsewhere_in_ethiopia: "Elsewhere in Ethiopia",
  main_source: "Main supplier",
  secondary_source: "Second supplier",
  occasional_backup: "Backup, now and then",
  disclosed: "Told us",
  recurring: "Again and again",
  "<1yr": "Less than 1 year",
  "1-3yrs": "1–3 years",
  "3yrs+": "More than 3 years",
  "<1": "Less than 1 year",
  "1-3": "1–3 years",
  "3-10": "3–10 years",
  "10+": "More than 10 years",
  relationship_trust: "Trust",
  range: "Range of products",
  very_satisfied: "Very happy",
  satisfied: "Happy",
  mixed: "Mixed",
  dissatisfied: "Not happy",
  availability: "Hard to find",
  stockouts: "Often out of stock",
  price_level: "Prices too high",
  price_volatility: "Prices change often",
  authenticity_counterfeit: "Fake products",
  wrong_spec_delivered: "Wrong item delivered",
  delivery_delay: "Late delivery",
  delivery_unreliable: "Delivery not reliable",
  trust_risk: "Trust problems",
  forex_import_access: "Hard to get foreign currency or to import",
  documentation_receipts: "No proper receipts or documents",
  warranty_returns: "Warranty and returns",
  observed: "We saw it",
  documented: "From a document",
  estimate: "Our estimate",
  assumption: "Our guess",
  occasional: "Now and then",
  constant: "All the time",
  critical: "Very serious",
  resolved_by_customer: "They solved it themselves",
  resolved_by_us: "We solved it",
  no_longer_relevant: "No longer a problem",
  quality_standard: "Quality level",
  authenticity_proof: "Proof it's genuine",
  consistent_availability: "Always available",
  delivery_speed: "Fast delivery",
  delivery_to_premises: "Delivery to their shop",
  small_orders_accepted: "Small orders accepted",
  return_policy: "Can return goods",
  verify_before_payment: "Check goods before paying",
  sample_first: "Sample first",
  formal_receipt: "Official receipt",
  confidentiality: "Keep it private",
  exclusivity: "Only for them (exclusive)",
  packaging_labelling: "Packaging and labels",
  can_meet: "We can do it",
  can_partially_meet: "We can partly do it",
  cannot_meet: "We can't do it",
  to_be_assessed: "Not checked yet",
  meeting_our_office: "Meeting at our office",
  third_party_intro: "Introduced by someone",
  us: "We did",
  customer: "They did",
  referrer: "The person who referred them",
  discovery: "Learning their needs",
  qualification: "Checking if they are a good fit",
  follow_up: "Follow-up",
  quote_discussion: "Talking about a quote",
  after_sales: "After the sale",
  no_change: "No change",
  send_information: "Send information",
  send_quote: "Send a quote",
  snoozed: "Put off for later",
  stale_data: "Old information",
  no_response_chase: "No reply yet",
  price_too_high: "Price too high",
  timing_missed: "Too late",
  spec_or_quality_mismatch: "Not what they wanted (details or quality)",
  moq_issue: "Supplier's minimum order too high",
  trust_not_established: "They didn't trust us yet",
  incumbent_matched: "Their current supplier matched our offer",
  no_response: "No reply",
  could_not_source: "We couldn't find it",
  proposed: "Proposed",
  active: "Active",
  paused: "Paused",
  ended: "Ended",
  consumers: "Ordinary people",
  businesses: "Other businesses",
  both: "Both",
};

export const SEVERITY_HELP: Record<string, string> = {
  low: "Small – just an inconvenience",
  medium: "Medium – costs them money or time",
  high: "Big – they lose sales or customers",
  critical: "Very big – they can't sell that product",
};

/** Words for "Can they decide to buy?" / "Can they approve payment?" (codes shared with other lists, so kept separate). */
export const AUTHORITY_LABELS: Record<string, string> = {
  final: "Yes",
  shared: "Shares the decision",
  recommends_only: "Only advises",
  none: "No",
  unknown: "Don't know",
};
export function authorityLabel(code: string | null | undefined): string {
  return (code && AUTHORITY_LABELS[code]) || "Don't know";
}

/** Simple status colours used everywhere: grey = not started, blue = in progress, amber = needs attention, green = done, red = problem. */
export type Tone = "neutral" | "info" | "warn" | "ok" | "danger" | "brand";
const TONES: Record<string, Tone> = {
  mentioned: "neutral", interested: "info", specified: "info", qualified: "ok", well_served: "neutral", not_pursuing: "neutral",
  prospect: "neutral", contacted: "info", in_discovery: "info", active_opportunity: "info", first_order_customer: "ok", repeat_customer: "ok", dormant: "warn", not_a_fit: "neutral", do_not_contact: "danger",
  forming: "info", ordering: "info", done: "ok",
  new: "neutral", needs_details: "warn", ready: "info", finding_suppliers: "info", quote_sent: "info", completed: "ok", declined: "danger",
  open: "info", closed: "neutral", received: "ok", chosen: "ok", not_chosen: "neutral", expired: "warn",
  draft: "neutral", sent: "info", accepted: "ok", replaced: "neutral",
  buying: "info", part_delivered: "warn", confirmed_by_supplier: "info", part_received: "warn",
  passed: "ok", partly: "warn", failed: "danger",
  unverified: "neutral", pending: "info", verified: "ok", conditional: "warn", rejected: "danger", inactive: "neutral",
  proposed: "info", active: "ok", paused: "warn", ended: "neutral", breached: "danger",
  identified: "neutral", sourcing: "info", quoted: "info", negotiating: "info", reserved: "warn", confirmed: "ok", in_fulfilment: "ok", delivered: "ok", closed_won: "ok", closed_lost: "danger", cancelled: "danger",
};
export function toneOf(code: string | null | undefined): Tone {
  return (code && TONES[code]) || "neutral";
}

export function label(code: string | null | undefined): string {
  if (code == null || code === "") return "—";
  if (globalLabels[code]) return globalLabels[code];
  if (LABEL_OVERRIDES[code]) return LABEL_OVERRIDES[code];
  if (/^[A-Z]/.test(code)) return code;
  const s = code.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function isOneOf<T extends readonly string[]>(list: T, v: unknown): v is T[number] {
  return typeof v === "string" && (list as readonly string[]).includes(v);
}

// ---------- owner-editable choices ----------
// Descriptive dropdowns the owner can add to, rename and hide (Settings → Lists, or "+ Add" inside any form).
// Statuses and stages are not here: the app's logic depends on their exact codes.
// Changes live in list_option with list_key "opt.<key>"; codes never change, so old records stay valid.

export const EDITABLE_OPT = {
  acquisitionSource: "How we found the customer",
  subCity: "Sub-cities",
  areaSuggestions: "Areas (suggestions)",
  businessType: "Kinds of business",
  decisionRoles: "Roles in buying",
  channel: "Ways to contact customers",
  interactionChannel: "How a conversation happened",
  purpose: "Reasons for a conversation",
  followUpAction: "Follow-up actions",
  language: "Languages",
  contactPermission: "Contact permission",
  salesChannels: "Where customers sell",
  pricePositioning: "Customer price level",
  sourceType: "Where customers buy now",
  restockTrigger: "What makes customers restock",
  paymentMethods: "How customers pay their suppliers",
  goodsReceipt: "How customers receive goods",
  constraints: "Customers' buying problems",
  problemCategory: "Problem types",
  conditionType: "Buying condition types",
  stockoutConsequences: "What happens when stock runs out",
  notAFitReason: "Reasons a customer is not a fit",
  notPursuingReason: "Reasons we stopped on a product",
  lostReason: "Reasons a deal was lost",
  unit: "Units",
  supplierType: "Supplier types",
  supplierCountry: "Supplier countries",
  supplierContactRole: "Supplier contact roles",
  supplierChannel: "Ways to contact suppliers",
  supplierPurpose: "Reasons for supplier contact",
  strengths: "Supplier strengths",
  priceSource: "Where a price came from",
  paymentMethod: "Payment methods",
  expenseCategory: "Cost types",
} as const satisfies Partial<Record<keyof typeof OPT, string>>;
export type EditableKey = keyof typeof EDITABLE_OPT;
export const EDITABLE_KEYS = Object.keys(EDITABLE_OPT) as EditableKey[];

/** One saved change: a new choice (custom) or a renamed/hidden built-in one. */
export type CustomOption = { key: string; code: string; label: string; hidden: boolean; sort: number };

const optRecord = OPT as unknown as Record<string, string[]>;
const BASE: Record<string, string[]> = Object.fromEntries(EDITABLE_KEYS.map((k) => [k, [...optRecord[k]]]));
const KEY_BY_ARRAY = new Map<readonly string[], EditableKey>(EDITABLE_KEYS.map((k) => [optRecord[k], k]));
// Codes used by only one list can be renamed everywhere; shared codes ("other", "call"…) only in that list's dropdown.
const CODE_COUNT: Record<string, number> = {};
for (const arr of Object.values(optRecord)) for (const c of arr) CODE_COUNT[c] = (CODE_COUNT[c] ?? 0) + 1;

let listLabels: Record<string, Record<string, string>> = {};
let globalLabels: Record<string, string> = {};
let hiddenCodes: Record<string, Set<string>> = {};
let customCodes: Record<string, Set<string>> = {};
let lastApplied: CustomOption[] = [];

/** Rebuilds the editable OPT lists from saved changes. The arrays are changed in place so every form sees them. */
export function applyCustomOptions(rows: CustomOption[]) {
  lastApplied = rows;
  listLabels = {};
  globalLabels = {};
  hiddenCodes = {};
  customCodes = {};
  for (const k of EDITABLE_KEYS) {
    const base = BASE[k];
    const mine = rows.filter((r) => r.key === k);
    const added = mine.filter((r) => !base.includes(r.code)).sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label));
    const otherAt = base.indexOf("other");
    const next = otherAt >= 0 ? [...base.slice(0, otherAt), ...added.map((r) => r.code), ...base.slice(otherAt)] : [...base, ...added.map((r) => r.code)];
    optRecord[k].splice(0, optRecord[k].length, ...next);
    listLabels[k] = {};
    hiddenCodes[k] = new Set();
    customCodes[k] = new Set(added.map((r) => r.code));
    for (const r of mine) {
      listLabels[k][r.code] = r.label;
      if (r.hidden) hiddenCodes[k].add(r.code);
      if (!base.includes(r.code) || CODE_COUNT[r.code] === 1) globalLabels[r.code] = r.label;
    }
  }
}

/** The saved changes currently applied (sent to the browser so client-side forms match). */
export function appliedCustomOptions(): CustomOption[] {
  return lastApplied;
}

/** Which editable list an OPT array is, if any. */
export function editableKeyOf(list: readonly string[]): EditableKey | null {
  return KEY_BY_ARRAY.get(list) ?? null;
}

/** Lists like sub-cities and countries store the name itself, not a code. */
export function usesTextCodes(key: EditableKey): boolean {
  return BASE[key].every((c) => /^[A-Z]/.test(c));
}

export function isBuiltIn(key: EditableKey, code: string): boolean {
  return BASE[key].includes(code);
}

/** Label of a choice inside one list (respects renames of shared codes). */
export function optLabel(key: EditableKey | null, code: string): string {
  return (key && listLabels[key]?.[code]) || label(code);
}

/** Choices to show in a form: hidden ones are left out unless the record already uses them. */
export function visibleChoices(key: EditableKey, current?: unknown): { code: string; label: string }[] {
  const cur = new Set(Array.isArray(current) ? (current as string[]) : current == null ? [] : [String(current)]);
  return optRecord[key].filter((c) => !hiddenCodes[key]?.has(c) || cur.has(c)).map((c) => ({ code: c, label: optLabel(key, c) }));
}

/** Every choice of one list for the management page, with its state. */
export function manageChoices(key: EditableKey): { code: string; label: string; hidden: boolean; custom: boolean }[] {
  return optRecord[key].map((c) => ({ code: c, label: optLabel(key, c), hidden: !!hiddenCodes[key]?.has(c), custom: !!customCodes[key]?.has(c) }));
}
