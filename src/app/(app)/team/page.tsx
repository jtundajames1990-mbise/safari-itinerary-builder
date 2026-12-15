import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { getPlanContext } from "@/lib/subscription/service";
import { limitText } from "@/lib/subscription/pricing";
import { formatDay } from "@/lib/subscription/dates";
import { AlertIcon, UsersIcon } from "@/components/public/icons";
import { AddStaffForm, RemoveStaffButton } from "./client";

export const metadata: Metadata = {
  title: "Team · Things To Do and Safaris",
};

export const dynamic = "force-dynamic";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function TeamPage() {
  const user = await requireUser();
  const [ctx, members] = await Promise.all([
    getPlanContext(user.operatorId),
    db.user.findMany({
      where: { operatorId: user.operatorId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
  ]);

  const owner = members[0];
  const limit = ctx.limits.staffLimit;
  const used = ctx.usage.staff;
  const unlimited = limit === null;
  const atLimit = !unlimited && used >= limit;
  const pct = unlimited ? 0 : limit === 0 ? 100 : Math.min(100, Math.round((used / limit) * 100));
  const legacy = ctx.limits.source === "legacy";
  const planName = legacy ? "Legacy workspace" : ctx.plan?.name ?? "Starter";

  return (
    <div>
      <PageHeader
        eyebrow="Team"
        title="Staff accounts"
        description="Give your team their own sign-in to the same workspace. Each person you add counts toward your plan’s staff allowance."
        actions={
          <Link href="/subscription" className="btn-outline">
            Subscription & usage
          </Link>
        }
      />

      <div className="mb-6 rounded-2xl border border-line bg-white p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-forest-mist text-forest-deep">
              <UsersIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-charcoal">Staff allowance</p>
              <p className="text-xs text-muted">
                {planName} · {legacy ? "plan limits are not applied" : unlimited ? "unlimited staff accounts" : `${limitText(limit)} staff account${limit === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>
          <p className="tabular text-sm text-muted">
            <span className={atLimit ? "font-semibold text-[#8A5A14]" : "font-semibold text-charcoal"}>{used}</span>
            {unlimited ? " used · no plan limit" : ` of ${limit} used`}
          </p>
        </div>
        <div
          className="usage-track mt-4"
          role="progressbar"
          aria-label="Staff accounts used"
          aria-valuemin={0}
          aria-valuemax={unlimited ? undefined : limit ?? undefined}
          aria-valuenow={unlimited ? undefined : Math.min(used, limit ?? used)}
          aria-valuetext={unlimited ? `${used} staff accounts, no plan limit` : `${used} of ${limit} staff accounts used`}
        >
          <div className={atLimit ? "usage-fill-warn" : "usage-fill"} style={{ width: unlimited ? "12%" : `${Math.max(pct, used > 0 ? 6 : 0)}%` }} />
        </div>
        {atLimit ? (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#C79A45]/40 bg-gold-pale/50 px-4 py-3 text-[13px] leading-relaxed text-[#5E4722] sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 flex-none" />
              <span>
                You’ve reached your plan’s staff allowance. Remove a teammate or upgrade your plan to add more people.
              </span>
            </p>
            <Link href="/subscription/plans" className="btn-primary btn-sm flex-none">
              Compare plans
            </Link>
          </div>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-5 md:p-6">
          <h2 className="font-display text-xl text-charcoal">People with access</h2>
          <p className="mt-1 text-xs text-muted">
            Everyone listed here can sign in to this workspace. The owner is the original sign-up account.
          </p>
          <ul className="mt-5 divide-y divide-line">
            {members.map((member) => {
              const isOwner = owner?.id === member.id;
              const isSelf = member.id === user.id;
              return (
                <li key={member.id} className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span
                    className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-forest text-[11px] font-semibold uppercase tracking-wide text-gold-soft"
                    aria-hidden="true"
                  >
                    {initials(member.name) || "?"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-charcoal">
                      <span className="truncate">{member.name}</span>
                      {isOwner ? (
                        <span className="chip border-forest/25 bg-forest-mist text-[10px] text-forest-deep">Owner</span>
                      ) : null}
                      {isSelf ? <span className="chip border-line bg-ivory text-[10px] text-muted">You</span> : null}
                    </p>
                    <p className="truncate text-xs text-muted">{member.email}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {member.role === "OPERATOR" ? "Workspace member" : member.role} · joined {formatDay(member.createdAt)}
                    </p>
                  </div>
                  {isOwner || isSelf ? (
                    <span className="text-[11px] text-muted">{isSelf ? "This is you" : "Workspace owner"}</span>
                  ) : (
                    <RemoveStaffButton memberId={member.id} memberName={member.name} />
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card p-5 md:p-6">
          <h2 className="font-display text-xl text-charcoal">Add a team member</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Create a login for someone on your team. They’ll sign in with the email and temporary password you set here —
            ask them to keep it private.
          </p>
          {atLimit ? (
            <div className="mt-5 rounded-xl border border-[#C79A45]/40 bg-gold-pale/50 px-4 py-4 text-[13px] leading-relaxed text-[#5E4722]">
              <p className="font-semibold">All staff seats are in use</p>
              <p className="mt-1">
                Your {ctx.plan?.name ?? "current"} plan includes {limitText(limit)} staff account{limit === 1 ? "" : "s"}. Remove someone from
                the list or upgrade to add another person.
              </p>
              <Link href="/subscription/plans" className="btn-primary btn-sm mt-3">
                See plans with more seats
              </Link>
            </div>
          ) : (
            <div className="mt-5">
              <AddStaffForm />
            </div>
          )}
        </section>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-muted">
        Staff accounts share the same workspace and data — only add people you trust. When someone leaves, remove their
        account promptly. Need to change your own password?{" "}
        <Link href="/settings" className="link-quiet">
          Go to settings
        </Link>
        .
      </p>
    </div>
  );
}
