import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";
import { isPlatformAdmin } from "@/lib/subscription/config";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const operator = await db.operator.findUnique({ where: { id: user.operatorId } });
  if (!operator) redirect("/login");

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar companyName={operator.name} userName={user.name} email={user.email} isAdmin={isPlatformAdmin(user)} />
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">{children}</div>
      </main>
    </div>
  );
}
