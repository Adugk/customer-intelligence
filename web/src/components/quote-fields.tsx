import type { Row } from "@/lib/db";
import type { ListItem } from "@/lib/list-utils";
import { choosable } from "@/lib/list-utils";
import { OPT } from "@/lib/options";
import { Area, Card, DateInput, Field, MoreFields, NumberInput, Select, Text } from "./ui";

/** Customer-quote form fields (new quote and edit draft). */
export function QuoteFields({ qt, line, costCurrency, suggestedRate, methods }: { qt?: Row; line?: Row; costCurrency?: string | null; suggestedRate?: number | null; methods?: ListItem[] }) {
  const cc = qt?.cost_currency ?? costCurrency ?? null;
  return (
    <div className="space-y-4">
      <Card title="Price for the customer">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Description" className="col-span-2 sm:col-span-4">
            <Text name="description" defaultValue={line?.description} />
          </Field>
          <Field label="Quantity *">
            <NumberInput name="qty" defaultValue={line?.qty} />
          </Field>
          <Field label="Price each *">
            <NumberInput name="unit_price" defaultValue={line?.unit_price} />
          </Field>
          <Field label="Currency">
            <Select name="currency" options={OPT.currency} defaultValue={qt?.currency ?? "ETB"} blank={false} />
          </Field>
          <Field label="Valid until *">
            <DateInput name="valid_until" defaultValue={qt?.valid_until} />
          </Field>
          {methods && (
            <Field label="Buying method" className="col-span-2" hint="Copied from the request. Change it only if this quote is for a different way of buying.">
              <select name="purchase_method" className="inp" defaultValue={qt?.purchase_method ?? ""}>
                <option value="">Not decided yet</option>
                {choosable(methods, qt?.purchase_method).map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Our service fee" hint="What we charge for finding and buying the goods.">
            <NumberInput name="service_fee" defaultValue={qt?.service_fee} />
          </Field>
        </div>
        <div className="mt-3">
        <MoreFields summary="Transport, customs, delivery and other charges (optional)" open={[qt?.transport_charge, qt?.duty_charge, qt?.local_delivery_charge, qt?.other_charge].some((v) => v != null && Number(v) !== 0)}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Transport (estimate)">
            <NumberInput name="transport_charge" defaultValue={qt?.transport_charge} />
          </Field>
          <Field label="Customs, tax, clearance (estimate)">
            <NumberInput name="duty_charge" defaultValue={qt?.duty_charge} />
          </Field>
          <Field label="Local delivery">
            <NumberInput name="local_delivery_charge" defaultValue={qt?.local_delivery_charge} />
          </Field>
          <Field label="Other">
            <NumberInput name="other_charge" defaultValue={qt?.other_charge} />
          </Field>
          <Field label="What the other charge is for">
            <Text name="other_charge_label" defaultValue={qt?.other_charge_label} />
          </Field>
        </div>
        </MoreFields>
        </div>
      </Card>
      <Card title="Terms the customer sees">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Payment terms" hint="e.g. 50% deposit to order, balance on delivery">
            <Text name="payment_terms" defaultValue={qt?.payment_terms} />
          </Field>
          <Field label="Expected delivery time" hint="e.g. 2–3 weeks after the deposit">
            <Text name="delivery_estimate" defaultValue={qt?.delivery_estimate} />
          </Field>
        </div>
        <div className="mt-3">
        <MoreFields summary="What's included, not included, and not certain yet (optional)" open={!!(qt?.included || qt?.exclusions || qt?.uncertain)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="What's included">
            <Area name="included" defaultValue={qt?.included} rows={2} />
          </Field>
          <Field label="What's not included">
            <Area name="exclusions" defaultValue={qt?.exclusions} rows={2} />
          </Field>
          <Field label="Not certain yet" className="sm:col-span-2" hint="Be honest about what may change, e.g. customs charges are an estimate">
            <Area name="uncertain" defaultValue={qt?.uncertain} rows={2} />
          </Field>
        </div>
        </MoreFields>
        </div>
      </Card>
      <Card title="Our cost (private — never shown to the customer)">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Supplier price each (estimate)" hint="What we expect to pay the supplier per unit.">
            <NumberInput name="est_unit_cost" defaultValue={line?.est_unit_cost} />
          </Field>
          <Field label="In currency">
            <Select name="cost_currency" options={OPT.currency} defaultValue={cc ?? "AED"} blank={false} />
          </Field>
          <Field label="Exchange rate: 1 of that currency = how much in the quote currency?" hint={suggestedRate ? `Latest recorded: ${suggestedRate}` : "Add rates on the Money page"}>
            <NumberInput name="cost_rate_to_quote" defaultValue={qt?.cost_rate_to_quote ?? suggestedRate ?? undefined} />
          </Field>
        </div>
      </Card>
    </div>
  );
}
