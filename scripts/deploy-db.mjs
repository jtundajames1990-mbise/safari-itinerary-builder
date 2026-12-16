import { execFileSync } from "node:child_process";

function shape(value) {
  if (!value) return "(unset)";
  try {
    const url = new URL(value);
    return `${url.protocol}//${url.hostname}${url.port ? `:${url.port}` : ""}${url.search ? "?…" : ""}`;
  } catch {
    return `non-url(len=${value.length})`;
  }
}

if (!process.env.VERCEL) {
  process.exit(0);
}

for (const key of ["DATABASE_URL", "DATABASE_URL_POOLED", "POSTGRES_URL", "PRISMA_DATABASE_URL"]) {
  console.log(`[db-deploy] ${key}: ${shape(process.env[key])}`);
}

const candidates = [
  process.env.DATABASE_URL,
  process.env.DATABASE_URL_POOLED,
  process.env.POSTGRES_URL,
  process.env.PRISMA_DATABASE_URL,
].filter((value) => typeof value === "string" && value.length > 0);

const direct = candidates.find((value) => /^postgres(ql)?:\/\//.test(value));
if (!direct) {
  console.log("[db-deploy] no postgres:// connection string available; skipping migrations");
  process.exit(0);
}

console.log("[db-deploy] applying PostgreSQL migrations");
execFileSync("npx", ["prisma", "migrate", "deploy", "--schema", "prisma/postgres/schema.prisma"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: direct },
});

const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient({ datasources: { db: { url: direct } } });
try {
  const operators = await prisma.operator.count();
  if (operators === 0) {
    console.log("[db-deploy] empty database detected; running seed");
    execFileSync("npx", ["tsx", "prisma/seed.ts"], {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: direct },
    });
  } else {
    console.log(`[db-deploy] database already initialized (${operators} operator(s))`);
    // An initialised partner database still needs the default written guides and
    // lessons. This only inserts missing slugs, so admin edits survive deploys.
    console.log("[db-deploy] seeding default help guides and tutorial lessons");
    execFileSync("npx", ["tsx", "scripts/seed-content.mts"], {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: direct },
    });
  }
} finally {
  await prisma.$disconnect();
}
