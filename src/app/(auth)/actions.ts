"use server";

import { randomInt } from "crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { authenticate, hashPassword, slugify, startSession } from "@/lib/auth";
import { loginSchema, registerSchema, zodMessage } from "@/lib/validation";
import { DEFAULT_WORKFLOW } from "@/lib/workflow";

export interface AuthState {
  error?: string;
  success?: string;
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: zodMessage(parsed.error) };

  const session = await authenticate(parsed.data.email, parsed.data.password);
  if (!session) return { error: "Email or password is incorrect." };

  redirect("/dashboard");
}

async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base);
  let candidate = root;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const exists = await db.operator.findUnique({ where: { slug: candidate } });
    if (!exists) return candidate;
    candidate = `${root}-${randomInt(1000, 9999)}`;
  }
  return `${root}-${Date.now()}`;
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    companyName: formData.get("companyName"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: zodMessage(parsed.error) };
  const { companyName, name, email, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with this email already exists." };

  const passwordHash = await hashPassword(password);
  const slug = await uniqueSlug(companyName);

  const user = await db.$transaction(async (tx) => {
    const operator = await tx.operator.create({
      data: {
        name: companyName,
        slug,
        email,
        workflowJson: JSON.stringify(DEFAULT_WORKFLOW),
      },
    });
    return tx.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: "OPERATOR",
        operatorId: operator.id,
      },
    });
  });

  await startSession({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    operatorId: user.operatorId,
  });

  redirect("/dashboard");
}
