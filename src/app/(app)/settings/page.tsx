import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { parseWorkflow } from "@/lib/workflow";
import { ProfileForm, WorkflowForm } from "./settings-forms";

export const dynamic = "force-dynamic";

function IntegrationRow({ label, status, detail }: { label: string; status: "on" | "off" | "manual"; detail: string }) {
  const tone =
    status === "on"
      ? "border-forest/20 bg-forest/5 text-forest"
      : status === "manual"
        ? "border-gold/30 bg-gold-pale/40 text-gold"
        : "border-line bg-ivory text-muted";
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-line px-4 py-3">
      <div>
        <p className="text-sm font-medium text-charcoal">{label}</p>
        <p className="mt-0.5 text-xs text-muted">{detail}</p>
      </div>
      <span className={`chip shrink-0 ${tone}`}>
        {status === "on" ? "Configured" : status === "manual" ? "Manual" : "Not configured"}
      </span>
    </div>
  );
}

export default async function SettingsPage() {
  const user = await requireUser();
  const [operator, team] = await Promise.all([
    db.operator.findUniqueOrThrow({ where: { id: user.operatorId } }),
    db.user.findMany({
      where: { operatorId: user.operatorId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true },
    }),
  ]);
  const workflow = parseWorkflow(operator.workflowJson);
  const mapsConfigured = Boolean(process.env.GOOGLE_MAPS_API_KEY);
  const emailConfigured = Boolean(process.env.SMTP_URL);
  const stripeKey = Boolean(process.env.STRIPE_SECRET_KEY);

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Your company identity, commercial defaults, proposal workflow and integration status. Secrets are never displayed here."
      />

      <div className="space-y-6">
        <ProfileForm
          operator={{
            name: operator.name,
            email: operator.email,
            phone: operator.phone,
            website: operator.website,
            address: operator.address,
            logoUrl: operator.logoUrl,
            brandColor: operator.brandColor,
            currency: operator.currency,
            taxRatePct: operator.taxRatePct,
            taxInclusive: operator.taxInclusive,
            defaultMarkupPct: operator.defaultMarkupPct,
            depositPct: operator.depositPct,
            termsText: operator.termsText,
          }}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <WorkflowForm workflow={workflow} />

          <div className="space-y-6">
            <div className="card p-5">
              <h2 className="font-display text-xl text-charcoal">Integrations</h2>
              <p className="mt-1 text-xs text-muted">
                Configured through server environment variables. Values themselves are never shown to the browser.
              </p>
              <div className="mt-4 space-y-2">
                <IntegrationRow
                  label="Route map data"
                  status={mapsConfigured ? "on" : "off"}
                  detail={
                    mapsConfigured
                      ? "GOOGLE_MAPS_API_KEY detected — drive estimates can be fetched server-side."
                      : "Set GOOGLE_MAPS_API_KEY to fetch drive distances. Until then, enter distances manually."
                  }
                />
                <IntegrationRow
                  label="Transactional email"
                  status={emailConfigured ? "on" : "off"}
                  detail={
                    emailConfigured
                      ? "SMTP_URL detected. A transport still needs wiring before email is delivered."
                      : "Set SMTP_URL and EMAIL_FROM to enable email delivery. Notifications are stored in-app meanwhile."
                  }
                />
                <IntegrationRow
                  label="Online card payments"
                  status={stripeKey ? "on" : "manual"}
                  detail={
                    stripeKey
                      ? "STRIPE_SECRET_KEY detected, but the Stripe provider is not implemented. Manual records still work."
                      : "Manual payment records (bank transfer, cash, card terminal) are fully supported."
                  }
                />
              </div>
            </div>

            <div className="card p-5">
              <h2 className="font-display text-xl text-charcoal">Team</h2>
              <p className="mt-1 text-xs text-muted">Everyone here can access this company’s data only.</p>
              <ul className="mt-4 space-y-2">
                {team.map((member) => (
                  <li key={member.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-2.5">
                    <div>
                      <p className="text-sm font-medium text-charcoal">{member.name}</p>
                      <p className="text-xs text-muted">{member.email}</p>
                    </div>
                    <span className="chip border-line bg-ivory text-muted">{member.role.toLowerCase()}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-line bg-ivory px-4 py-3 text-xs text-muted">
              Security: sessions are signed httpOnly cookies, every query is scoped to your company, and all actions are
              re-checked server-side. Share links are stored hashed and can be revoked from any issued proposal.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
