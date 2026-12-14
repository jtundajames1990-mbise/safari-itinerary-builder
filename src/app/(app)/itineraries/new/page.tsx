import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { CreateWizard } from "./wizard";

export const dynamic = "force-dynamic";

export default async function NewItineraryPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string }>;
}) {
  const user = await requireUser();
  const { intent } = await searchParams;
  const [operator, clients] = await Promise.all([
    db.operator.findUnique({ where: { id: user.operatorId } }),
    db.client.findMany({
      where: { operatorId: user.operatorId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true, phone: true },
      take: 200,
    }),
  ]);

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow={intent === "quote" ? "New quotation" : "New itinerary"}
        title={intent === "quote" ? "Price a new journey" : "Create an itinerary"}
        description="Trip details first; you will build the daily programme, pricing and proposal next."
      />
      <CreateWizard clients={clients} defaultCurrency={operator?.currency ?? "USD"} />
    </div>
  );
}
