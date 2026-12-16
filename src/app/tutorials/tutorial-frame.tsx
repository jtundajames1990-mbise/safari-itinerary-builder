import type { ReactNode } from "react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";
import { PublicShell } from "@/components/public/public-shell";
import { isPlatformAdmin } from "@/lib/subscription/config";

/**
 * Signed-in partners browse tutorials inside their workspace shell; visitors see
 * the public site shell (the same framing the Help & Training Center uses).
 */
export async function TutorialFrame({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (session) {
    const operator = await db.operator.findUnique({
      where: { id: session.operatorId },
      select: { name: true },
    });
    if (operator) {
      return (
        <div className="min-h-screen lg:flex">
          <Sidebar
            companyName={operator.name}
            userName={session.name}
            email={session.email}
            isAdmin={isPlatformAdmin(session)}
          />
          <main className="min-w-0 flex-1">
            <div className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-10">{children}</div>
          </main>
        </div>
      );
    }
  }
  return <PublicShell signedIn={Boolean(session)}>{children}</PublicShell>;
}
