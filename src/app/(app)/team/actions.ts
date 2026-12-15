"use server";

import { revalidatePath } from "next/cache";
import { requireUser, hashPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { checkStaffAllowance } from "@/lib/subscription/service";

export interface TeamState {
  error?: string;
  success?: string;
}

export async function addStaffAction(_prev: TeamState, formData: FormData): Promise<TeamState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (name.length < 2) return { error: "Enter the team member’s full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Set a temporary password of at least 8 characters." };

  const allowance = await checkStaffAllowance(user.operatorId);
  if (!allowance.ok) return { error: allowance.error };

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return { error: "An account with this email already exists. Use a different email address." };

  try {
    const passwordHash = await hashPassword(password);
    const member = await db.user.create({
      data: { email, name, passwordHash, role: "OPERATOR", operatorId: user.operatorId },
    });
    await logAudit({
      operatorId: user.operatorId,
      userId: user.id,
      action: "team.member_added",
      entity: "User",
      entityId: member.id,
      detail: { email, name },
    });
    revalidatePath("/team");
    revalidatePath("/subscription");
    return { success: `${name} can now sign in with ${email}. Share the temporary password securely and ask them to keep it private.` };
  } catch (error) {
    console.error("[team] add member failed", error);
    return { error: "We couldn’t add this team member just now. Please try again." };
  }
}

export async function removeStaffAction(memberId: string): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const target = await db.user.findFirst({ where: { id: memberId, operatorId: user.operatorId } });
  if (!target) return { ok: false, error: "That team member could not be found." };
  if (target.id === user.id) return { ok: false, error: "You can’t remove your own account." };

  const owner = await db.user.findFirst({
    where: { operatorId: user.operatorId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  if (owner && target.id === owner.id) {
    return { ok: false, error: "The workspace owner can’t be removed." };
  }

  try {
    await db.user.delete({ where: { id: target.id } });
    await logAudit({
      operatorId: user.operatorId,
      userId: user.id,
      action: "team.member_removed",
      entity: "User",
      entityId: target.id,
      detail: { email: target.email, name: target.name },
    });
    revalidatePath("/team");
    revalidatePath("/subscription");
    return { ok: true };
  } catch (error) {
    console.error("[team] remove member failed", error);
    return { ok: false, error: "We couldn’t remove this team member just now. Please try again." };
  }
}
