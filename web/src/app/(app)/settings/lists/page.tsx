import { Card, Details, ErrorNote, PageHeader } from "@/components/ui";
import { addCategory, addListOption, addOptChoice, mergeCategory, moveListOption, renameCategory, renameListOption, renameOptChoice, toggleListOption, toggleOptChoice } from "@/lib/actions/lists";
import { EDITABLE_KEYS, EDITABLE_OPT, manageChoices } from "@/lib/options";
import { q } from "@/lib/db";
import { getList, LIST_KEYS, type ListKey } from "@/lib/lists";

export const dynamic = "force-dynamic";

async function usage(key: ListKey): Promise<Record<string, number>> {
  const rows =
    key === "sector"
      ? await q(
          `select v as code, count(*)::int as n from (
             select jsonb_array_elements_text(sectors) v from business where archived_at is null
             union all select jsonb_array_elements_text(categories) from supplier where archived_at is null) x group by v`,
        )
      : key === "purchase_method"
        ? await q(
            `select v as code, count(*)::int as n from (
               select purchase_method v from sourcing_request union all select purchase_method from customer_quote
               union all select purchase_method from customer_order union all select purchase_method from buying_group
               union all select jsonb_array_elements_text(preferred_methods) from business where archived_at is null) x where v is not null group by v`,
          )
        : await q("select customer_type as code, count(*)::int as n from business where archived_at is null and customer_type is not null group by customer_type");
  return Object.fromEntries(rows.map((r) => [r.code, r.n]));
}

export default async function ListsPage({ searchParams }: PageProps<"/settings/lists">) {
  const sp = await searchParams;
  const openKey = typeof sp.open === "string" ? sp.open : null;
  const keys = Object.keys(LIST_KEYS) as ListKey[];
  const lists = await Promise.all(keys.map(async (k) => ({ key: k, items: await getList(k), used: await usage(k) })));
  const cats = await q(
    `select c.id, c.name, c.parent_id, p.name as parent_name,
       (select count(*)::int from product where category_id = c.id) + (select count(*)::int from product_requirement where category_id = c.id)
         + (select count(*)::int from business_interest where category_id = c.id) as used
     from product_category c left join product_category p on p.id = c.parent_id
     order by coalesce(p.sort_order, c.sort_order), coalesce(p.name, c.name), c.parent_id is not null, c.sort_order, c.name`,
  );
  const tops = cats.filter((c) => !c.parent_id);

  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title="Lists" subtitle="The choices shown in forms. Add new ones when your business changes. Renaming changes the name everywhere; hiding keeps old records as they are." back={{ href: "/settings", label: "Settings" }} />
      <ErrorNote message={typeof sp.error === "string" ? sp.error : null} />

      {lists.map(({ key, items, used }) => (
        <section id={key} key={key}>
          <Card title={LIST_KEYS[key].title}>
            <p className="mb-3 text-sm text-muted">{LIST_KEYS[key].help}</p>
            <ul className="divide-y divide-line">
              {items.map((o, i) => (
                <li key={o.code} className={`flex flex-wrap items-center gap-2 py-2 text-sm ${o.archived ? "text-muted" : ""}`}>
                  <span className="min-w-0 flex-1">
                    {o.label}
                    {o.archived && " (hidden)"}
                    {o.description && <span className="block text-xs text-muted">{o.description}</span>}
                  </span>
                  <span className="text-xs text-muted tabular-nums">{used[o.code] ?? 0} using it</span>
                  {!o.archived && (
                    <span className="flex gap-1">
                      <form action={moveListOption}>
                        <input type="hidden" name="list_key" value={key} />
                        <input type="hidden" name="code" value={o.code} />
                        <input type="hidden" name="dir" value="up" />
                        <button className="btn-ghost px-2 py-1 text-xs" disabled={i === 0} aria-label={`Move ${o.label} up`}>
                          ↑
                        </button>
                      </form>
                      <form action={moveListOption}>
                        <input type="hidden" name="list_key" value={key} />
                        <input type="hidden" name="code" value={o.code} />
                        <input type="hidden" name="dir" value="down" />
                        <button className="btn-ghost px-2 py-1 text-xs" aria-label={`Move ${o.label} down`}>
                          ↓
                        </button>
                      </form>
                    </span>
                  )}
                  <Details summary="Change">
                    <form action={renameListOption} className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                      <input type="hidden" name="list_key" value={key} />
                      <input type="hidden" name="code" value={o.code} />
                      <input className="inp" name="label" defaultValue={o.label} required maxLength={80} aria-label="Name" />
                      <input className="inp" name="description" defaultValue={o.description ?? ""} placeholder="Short explanation (optional)" maxLength={200} aria-label="Explanation" />
                      <button className="btn-primary">Save</button>
                    </form>
                    {o.code !== "other" && (
                      <form action={toggleListOption} className="mt-2">
                        <input type="hidden" name="list_key" value={key} />
                        <input type="hidden" name="code" value={o.code} />
                        <button className="text-xs text-brand">{o.archived ? "Show again in forms" : "Hide from forms (old records keep it)"}</button>
                      </form>
                    )}
                  </Details>
                </li>
              ))}
            </ul>
            <form action={addListOption} className="mt-3 flex gap-2">
              <input type="hidden" name="list_key" value={key} />
              <input className="inp" name="label" placeholder="New one, e.g. Mobile phone repair shops" required maxLength={80} aria-label={`New ${LIST_KEYS[key].title}`} />
              <button className="btn-primary shrink-0">Add</button>
            </form>
          </Card>
        </section>
      ))}

      <Card title="Other choices in forms">
        <p className="mb-3 text-sm text-muted">
          Every other list of choices you pick from in forms. Open one to add, rename or hide choices. You can also add a choice straight from any form with
          “+ Add a new choice”. Statuses and stages (like order status) are fixed because the app works with them.
        </p>
        <div className="space-y-2">
          {EDITABLE_KEYS.map((key) => {
            const items = manageChoices(key);
            return (
              <section id={`opt-${key}`} key={key} className="scroll-mt-20">
                <Details summary={`${EDITABLE_OPT[key]} (${items.filter((i) => !i.hidden).length})`} open={openKey === key}>
                  <div className="px-4 pb-4">
                    <ul className="divide-y divide-line">
                      {items.map((o) => (
                        <li key={o.code} className={`flex flex-wrap items-center gap-2 py-2 text-sm ${o.hidden ? "text-muted" : ""}`}>
                          <span className="min-w-0 flex-1">
                            {o.label}
                            {o.hidden && " (hidden)"}
                            {o.custom && <span className="ml-2 text-xs text-muted">added by you</span>}
                          </span>
                          <Details summary="Change">
                            <form action={renameOptChoice} className="mt-2 flex gap-2 px-4">
                              <input type="hidden" name="opt_key" value={key} />
                              <input type="hidden" name="code" value={o.code} />
                              <input className="inp" name="label" defaultValue={o.label} required maxLength={80} aria-label="Name" />
                              <button className="btn-primary shrink-0">Save</button>
                            </form>
                            <form action={toggleOptChoice} className="mt-2 px-4 pb-3">
                              <input type="hidden" name="opt_key" value={key} />
                              <input type="hidden" name="code" value={o.code} />
                              <button className="text-xs text-brand">{o.hidden ? "Show again in forms" : "Hide from forms (old records keep it)"}</button>
                            </form>
                          </Details>
                        </li>
                      ))}
                    </ul>
                    <form action={addOptChoice} className="mt-3 flex gap-2">
                      <input type="hidden" name="opt_key" value={key} />
                      <input className="inp" name="label" placeholder="New choice" required maxLength={80} aria-label={`New choice for ${EDITABLE_OPT[key]}`} />
                      <button className="btn-primary shrink-0">Add</button>
                    </form>
                  </div>
                </Details>
              </section>
            );
          })}
        </div>
      </Card>

      <section id="categories">
        <Card title="Product categories">
          <p className="mb-3 text-sm text-muted">Used for products, product needs and customers&apos; product interests. To remove one, move everything in it into another category.</p>
          <ul className="divide-y divide-line">
            {cats.map((c) => (
              <li key={c.id} className={`flex flex-wrap items-center gap-2 py-2 text-sm ${c.parent_id ? "pl-5" : "font-medium"}`}>
                <span className="min-w-0 flex-1">{c.parent_id ? `↳ ${c.name}` : c.name}</span>
                <span className="text-xs font-normal text-muted tabular-nums">{c.used} using it</span>
                <Details summary="Change">
                  <form action={renameCategory} className="mt-2 flex gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input className="inp" name="name" defaultValue={c.name} required maxLength={80} aria-label="Name" />
                    <button className="btn-primary">Save</button>
                  </form>
                  <form action={mergeCategory} className="mt-2 flex gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <select className="inp" name="into_id" required defaultValue="" aria-label="Move everything into">
                      <option value="" disabled>
                        Move everything into…
                      </option>
                      {cats
                        .filter((x) => x.id !== c.id && x.parent_id !== c.id)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.parent_name ? `${x.parent_name} › ${x.name}` : x.name}
                          </option>
                        ))}
                    </select>
                    <button className="btn-ghost shrink-0">Move and remove</button>
                  </form>
                </Details>
              </li>
            ))}
          </ul>
          <form action={addCategory} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input className="inp" name="name" placeholder="New category" required maxLength={80} aria-label="New category" />
            <select className="inp" name="parent_id" defaultValue="" aria-label="Inside">
              <option value="">Main category</option>
              {tops.map((t) => (
                <option key={t.id} value={t.id}>
                  Inside: {t.name}
                </option>
              ))}
            </select>
            <button className="btn-primary">Add</button>
          </form>
        </Card>
      </section>
    </div>
  );
}
