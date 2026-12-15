import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    const user = await db.user.findUnique({ where: { id: session.id }, select: { id: true } });
    if (user) redirect("/dashboard");
  }
  return <AuthForm mode="login" />;
}
