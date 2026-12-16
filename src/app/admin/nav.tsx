"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const TABS = [
  { href: "/admin/payments", label: "Payments & subscriptions" },
  { href: "/admin/verifications", label: "Verifications" },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/help", label: "Help & Training" },
  { href: "/admin/tutorials", label: "Tutorials" },
];

export function AdminNav() {
  const pathname = usePathname() ?? "";
  return (
    <nav className="mt-4 flex gap-1 overflow-x-auto" aria-label="Admin sections">
      {TABS.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={clsx(
              "whitespace-nowrap border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors",
              active
                ? "border-gold-soft text-ivory"
                : "border-transparent text-ivory/60 hover:text-ivory",
            )}
            aria-current={active ? "page" : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
