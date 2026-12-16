/**
 * Content-only seeding: inserts the default help guides and the 45 tutorial
 * lessons without touching plans, operators, users or library items.
 */
import { db } from "../src/lib/db";
import { ensureHelpSeeded } from "../src/lib/help/seed";
import { ensureTutorialsSeeded } from "../src/lib/tutorial/seed";

async function main() {
  const before = {
    help: await db.helpGuide.count(),
    tutorials: await db.tutorial.count(),
  };
  const helpCreated = await ensureHelpSeeded();
  const tutorialsCreated = await ensureTutorialsSeeded();
  console.log(
    `help guides: ${before.help} -> ${await db.helpGuide.count()} (+${helpCreated})`,
  );
  console.log(
    `tutorials: ${before.tutorials} -> ${await db.tutorial.count()} (+${tutorialsCreated})`,
  );
  console.log(
    `lessons with a linked video: ${await db.tutorial.count({ where: { youtubeId: { not: null } } })}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
