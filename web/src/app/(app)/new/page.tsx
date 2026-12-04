import Link from "next/link";
import { NEW_ITEMS } from "@/lib/new-items";
import { PageHeader } from "@/components/ui";

export default function NewPage() {
  return (
    <div className="max-w-xl">
      <PageHeader title="Add something new" subtitle="What would you like to add?" />
      <ul className="card divide-y divide-line">
        {NEW_ITEMS.map((n) => (
          <li key={n.href}>
            <Link href={n.href} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
              <span>
                <span className="block font-semibold">New {n.label.toLowerCase()}</span>
                <span className="block text-sm text-muted">{n.desc}</span>
              </span>
              <span className="text-muted" aria-hidden>
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
