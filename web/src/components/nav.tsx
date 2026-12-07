"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NEW_ITEMS } from "@/lib/new-items";

/** Pages hidden in Simple mode (kept in sync with ADVANCED_PAGES in lib/settings). */
const ADVANCED = ["/agreements", "/demand", "/results"];

/** The main menu, in groups. Every page in the app is reachable from here. */
const GROUPS: { title?: string; links: { href: string; label: string }[] }[] = [
  { links: [{ href: "/", label: "Today" }] },
  {
    title: "Selling",
    links: [
      { href: "/customers", label: "Customers" },
      { href: "/requests", label: "Requests" },
      { href: "/orders", label: "Orders" },
    ],
  },
  {
    title: "Buying",
    links: [
      { href: "/suppliers", label: "Suppliers" },
      { href: "/products", label: "Products" },
    ],
  },
  {
    title: "Planning",
    links: [
      { href: "/follow-ups", label: "Follow-ups" },
      { href: "/agreements", label: "Agreements" },
      { href: "/demand", label: "Demand" },
      { href: "/money", label: "Money" },
      { href: "/results", label: "Results" },
    ],
  },
];


function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/requests") return ["/requests", "/cases", "/quotes"].some((p) => path.startsWith(p)) && path !== "/requests/new";
  if (href === "/orders") return path.startsWith("/orders") || path.startsWith("/purchase-orders");
  if (href === "/demand") return path.startsWith("/demand") || path.startsWith("/groups");
  if (href === "/customers") return ["/customers", "/prospects", "/requirements"].some((p) => path.startsWith(p)) && path !== "/customers/new";
  if (href === "/suppliers") return path.startsWith("/suppliers") && path !== "/suppliers/new";
  if (href === "/settings") return ["/settings", "/pipeline", "/opportunities"].some((p) => path.startsWith(p));
  return path === href || path.startsWith(href + "/");
}

const linkCls = (on: boolean) => `block rounded-lg px-3 py-2 text-sm font-medium ${on ? "bg-brand/10 text-brand" : "text-muted hover:bg-surface-2 hover:text-ink"}`;

export function Sidebar({ logout, simple }: { logout: () => Promise<void>; simple: boolean }) {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute("open");
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menu.current && !menu.current.contains(e.target as Node)) menu.current.removeAttribute("open");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu.current?.removeAttribute("open");
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface px-3 py-5 nav:flex">
      <div className="mb-5 px-2 text-sm font-semibold">Customer Intelligence</div>
      <details ref={menu} className="relative mb-4">
        <summary className="btn-primary w-full cursor-pointer list-none">+ New</summary>
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-line bg-surface shadow-lg">
          {NEW_ITEMS.map((n) => (
            <Link key={n.href} href={n.href} onClick={close} className="block px-3 py-2.5 text-sm hover:bg-surface-2">
              {n.label}
            </Link>
          ))}
        </div>
      </details>
      <nav className="flex flex-col gap-3 overflow-y-auto">
        {GROUPS.map((g) => ({ ...g, links: simple ? g.links.filter((l) => !ADVANCED.includes(l.href)) : g.links })).map((g, i) => (
          <div key={i}>
            {g.title && <div className="mb-1 px-3 text-xs font-semibold tracking-wide text-muted/80 uppercase">{g.title}</div>}
            <div className="flex flex-col gap-0.5">
              {g.links.map((l) => (
                <Link key={l.href} href={l.href} className={linkCls(isActive(path, l.href))}>
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-0.5 border-t border-line pt-3">
        <Link href="/settings" className={linkCls(isActive(path, "/settings"))}>
          Settings and backup
        </Link>
        <form action={logout}>
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink">Sign out</button>
        </form>
      </div>
    </aside>
  );
}

const BOTTOM = [
  { href: "/", label: "Today" },
  { href: "/customers", label: "Customers" },
  { href: "/new", label: "New", primary: true },
  { href: "/requests", label: "Requests" },
  { href: "/more", label: "More" },
];

/** Phones and tablets held upright: a bar at the bottom of the screen. */
export function BottomNav() {
  const path = usePathname();
  const inMain = ["/", "/customers", "/requests"].some((h) => isActive(path, h));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] nav:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {BOTTOM.map((l) => {
          const active = l.primary ? path === "/new" : l.href === "/more" ? path === "/more" || (!inMain && path !== "/new" && !NEW_ITEMS.some((n) => n.href === path)) : isActive(path, l.href);
          return (
            <Link key={l.href} href={l.href} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${active ? "text-brand" : "text-muted"}`}>
              {l.primary ? (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-xl leading-none text-brand-ink" aria-label="Add something new">
                  +
                </span>
              ) : (
                l.label
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
