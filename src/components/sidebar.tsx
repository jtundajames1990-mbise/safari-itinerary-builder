"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { logoutAction } from "@/app/(app)/actions";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  {
    href: "/itineraries",
    label: "Itineraries",
    icon: "M9 20l-5.5 1.5V5L9 3.5m0 16.5L15 21m-6-1.5V3.5m6 17.5l5.5-1.5V3L15 4.5m0 16.5V4.5",
  },
  {
    href: "/clients",
    label: "Clients",
    icon: "M16 19c0-2.8-1.8-4.5-4-4.5S8 16.2 8 19M12 11a3.2 3.2 0 100-6.4A3.2 3.2 0 0012 11zM20 18.6c0-2.2-1.2-3.6-3-4M4 18.6c0-2.2 1.2-3.6 3-4",
  },
  {
    href: "/library",
    label: "Library",
    icon: "M4 5.5A2.5 2.5 0 016.5 3H20v15.5H6.5A2.5 2.5 0 004 21V5.5zM4 18.5A2.5 2.5 0 016.5 16H20",
  },
  {
    href: "/templates",
    label: "Templates",
    icon: "M12 3l8 4.5-8 4.5-8-4.5L12 3zM4 12l8 4.5 8-4.5M4 16.5L12 21l8-4.5",
  },
  {
    href: "/bookings",
    label: "Bookings",
    icon: "M7 3v3M17 3v3M4 8h16M4 6h16v15H4V6zm4 8h2m4 0h2m-8 4h2",
  },
  {
    href: "/subscription",
    label: "Subscription",
    icon: "M3 6h18v12H3zM3 10h18M7 15h4",
  },
  {
    href: "/team",
    label: "Team",
    icon: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: "M5 7h10M19 7h0M5 12h4M13 12h6M5 17h0M9 17h10M17 5v4M9 10v4M19 15v4",
  },
  {
    href: "/tutorials",
    label: "Tutorials & Learning",
    icon: "M3 6.5L12 3l9 3.5-9 3.5-9-3.5zM7 10.5V15c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4.5M21 6.5V12",
  },
  {
    href: "/help",
    label: "Help & Training Center",
    icon: "M12 6.5C10.5 5.2 8.5 4.5 5 4.5v13c3.5 0 5.5.7 7 2 1.5-1.3 3.5-2 7-2v-13c-3.5 0-5.5.7-7 2zM12 6.5v13",
  },
];

function NavIcon({ d }: { d: string }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/things-to-do-and-safaris.png" alt="" className="h-9 w-9 flex-none" />
      <span className="leading-none">
        <span className="block font-display text-[15px] leading-tight text-ivory">Things To Do and Safaris</span>
        <span className="mt-1 block text-[8px] uppercase tracking-luxe text-gold-soft">
          Marketplace
        </span>
      </span>
    </Link>
  );
}

function NavList({ pathname, onNavigate, isAdmin }: { pathname: string; onNavigate?: () => void; isAdmin?: boolean }) {
  return (
    <nav className="space-y-1">
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={clsx(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
              active
                ? "bg-ivory/10 text-ivory shadow-[inset_2px_0_0_0_#B08D57]"
                : "text-ivory/65 hover:bg-ivory/5 hover:text-ivory",
            )}
          >
            <span className={active ? "text-gold-soft" : "text-ivory/50"}>
              <NavIcon d={item.icon} />
            </span>
            {item.label}
          </Link>
        );
      })}
      {isAdmin ? (
        <>
          <div className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-luxe text-ivory/35">Platform</div>
          {[
            { href: "/admin/payments", label: "Payments" },
            { href: "/admin/verifications", label: "Verifications" },
            { href: "/admin/enquiries", label: "Enquiries" },
            { href: "/admin/help", label: "Help & Training" },
            { href: "/admin/tutorials", label: "Tutorials" },
          ].map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={clsx(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-ivory/10 text-gold-soft shadow-[inset_2px_0_0_0_#B08D57]"
                    : "text-ivory/55 hover:bg-ivory/5 hover:text-ivory",
                )}
              >
                <span className={clsx("h-1.5 w-1.5 flex-none rounded-full", active ? "bg-gold-soft" : "bg-ivory/30")} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </>
      ) : null}
    </nav>
  );
}

export function Sidebar({
  companyName,
  userName,
  email,
  isAdmin = false,
}: {
  companyName: string;
  userName: string;
  email: string;
  isAdmin?: boolean;
}) {
  const pathname = usePathname() ?? "/dashboard";

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center justify-between bg-forest px-4 py-3 lg:hidden">
        <Brand />
        <details className="group relative">
          <summary className="btn cursor-pointer list-none border border-ivory/20 text-xs text-ivory">
            Menu
          </summary>
          <div className="absolute right-0 top-11 max-h-[70vh] w-60 overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-lift">
            <div className="rounded-xl bg-forest p-2">
              <NavList pathname={pathname} isAdmin={isAdmin} />
            </div>
            <form action={logoutAction} className="mt-2 border-t border-line pt-2">
              <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50">
                Sign out
              </button>
            </form>
          </div>
        </details>
      </header>

      <aside className="sticky top-0 hidden h-screen w-[264px] flex-none flex-col bg-forest px-4 py-7 lg:flex">
        <div className="px-2">
          <Brand />
        </div>

        <Link href="/itineraries/new" className="btn-gold mt-8 w-full justify-center text-[13px]">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          Create itinerary
        </Link>

        <div className="mt-7 px-3 text-[10px] font-semibold uppercase tracking-luxe text-ivory/35">
          Workspace
        </div>
        <div className="mt-2 overflow-y-auto">
          <NavList pathname={pathname} isAdmin={isAdmin} />
        </div>

        <div className="mt-auto border-t border-ivory/10 pt-5">
          <p className="truncate px-3 font-display text-sm text-ivory">{companyName}</p>
          <p className="truncate px-3 text-xs text-ivory/50">
            {userName} · {email}
          </p>
          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-ivory/60 hover:bg-ivory/5 hover:text-ivory"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
