import { execFileSync } from "node:child_process";

const usePostgres =
  Boolean(process.env.VERCEL) ||
  process.env.DATABASE_PROVIDER === "postgres" ||
  /^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "");

const args = usePostgres
  ? ["prisma", "generate", "--schema", "prisma/postgres/schema.prisma"]
  : ["prisma", "generate"];

try {
  execFileSync("npx", args, { stdio: "inherit" });
} catch {
  process.exit(1);
}
