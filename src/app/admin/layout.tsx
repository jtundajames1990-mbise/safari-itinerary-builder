import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { isPlatformAdmin } from "@/lib/subscription/config";
import { AdminNav } from "./nav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  if (!isPlatformAdmin(user)) notFound();

  return (
    <div className="min-h-screen bg-ivory/50">
      <header className="bg-forest-deep text-ivory">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-4 md:px-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/things-to-do-and-safaris.png" alt="" className="h-9 w-9 flex-none" />
            <div className="leading-none">
              <p className="font-display text-base text-ivory">Platform admin</p>
              <p className="mt-1 text-[8px] uppercase tracking-luxe text-gold-soft">Things To Do and Safaris</p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-ivory/70">
            <span className="hidden sm:inline">{user.email}</span>
            <Link
              href="/dashboard"
              className="rounded-full border border-ivory/25 px-3 py-1.5 text-xs font-medium text-ivory transition-colors hover:bg-ivory/10"
            >
              Partner workspace
            </Link>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 md:px-8">
          <AdminNav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">{children}</main>
    </div>
  );
}
