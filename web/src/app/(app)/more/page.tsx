import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ADVANCED_PAGES, getSimpleMode } from "@/lib/settings";
import { logout } from "../../(auth)/actions";

/** The same groups as the side menu on larger screens. */
const GROUPS = [
  {
    title: "Selling",
    links: [
      { href: "/orders", label: "Orders", desc: "Customer orders and supplier orders" },
      { href: "/prospects", label: "Prospects", desc: "Businesses and people you want to approach" },
    ],
  },
  {
    title: "Buying",
    links: [
      { href: "/suppliers", label: "Suppliers", desc: "Who you buy from, their products and prices" },
      { href: "/products", label: "Products", desc: "Your list of products" },
    ],
  },
  {
    title: "Planning",
    links: [
      { href: "/follow-ups", label: "Follow-ups", desc: "Calls, visits and messages you planned" },
      { href: "/agreements", label: "Agreements", desc: "Exclusive products and recurring supply" },
      { href: "/demand", label: "Demand", desc: "How much customers need, added up by product" },
      { href: "/money", label: "Money", desc: "Exchange rates, payments, who owes what" },
      { href: "/results", label: "Results", desc: "Which ways of finding customers turn into buyers" },
    ],
  },
  {
    title: "Settings",
    links: [{ href: "/settings", label: "Settings and backup", desc: "Two-step sign-in, backup, editable lists" }],
  },
];

export default async function MorePage() {
  const simple = await getSimpleMode();
  const groups = GROUPS.map((g) => ({ ...g, links: simple ? g.links.filter((l) => !ADVANCED_PAGES.includes(l.href)) : g.links }));
  return (
    <>
      <PageHeader title="More" />
      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.title}>
            <h2 className="mb-1.5 px-1 text-xs font-semibold tracking-wide text-muted uppercase">{g.title}</h2>
            <ul className="card divide-y divide-line">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block px-4 py-3 hover:bg-surface-2">
                    <div className="font-medium">{l.label}</div>
                    <div className="text-sm text-muted">{l.desc}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <form action={logout}>
        <button className="btn-ghost mt-5 w-full">Sign out</button>
      </form>
    </>
  );
}
