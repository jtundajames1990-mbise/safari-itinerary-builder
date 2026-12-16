import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PLAN_SEEDS } from "../src/lib/subscription/catalog";
import { ensureHelpSeeded } from "../src/lib/help/seed";
import { ensureTutorialsSeeded } from "../src/lib/tutorial/seed";

const prisma = new PrismaClient();

/** Seeds the plan catalog once. Existing plan rows are never overwritten. */
async function seedPlans() {
  for (const seed of PLAN_SEEDS) {
    await prisma.plan.upsert({
      where: { id: seed.id },
      update: {},
      create: {
        id: seed.id,
        name: seed.name,
        tagline: seed.tagline,
        description: seed.description,
        audience: seed.audience,
        currency: seed.currency,
        monthlyPriceCents: seed.monthlyPriceCents,
        annualPriceCents: seed.annualPriceCents,
        free: seed.free,
        customPricing: seed.customPricing,
        recommended: seed.recommended,
        sortOrder: seed.sortOrder,
        active: true,
        listingLimit: seed.listingLimit,
        staffLimit: seed.staffLimit,
        featuredPlacements: seed.featuredPlacements,
        analyticsLevel: seed.analyticsLevel,
        supportLevel: seed.supportLevel,
        entitlementsJson: JSON.stringify(seed.entitlements),
        featuresJson: JSON.stringify(seed.features),
        categoryFeaturesJson: JSON.stringify(seed.categoryFeatures),
        excludedJson: JSON.stringify(seed.excluded),
      },
    });
    for (const [category, price] of Object.entries(seed.categoryPrices)) {
      if (!price) continue;
      await prisma.planCategory.upsert({
        where: { planId_category: { planId: seed.id, category } },
        update: {},
        create: {
          planId: seed.id,
          category,
          monthlyPriceCents: price.monthlyPriceCents,
          annualPriceCents: price.annualPriceCents,
        },
      });
    }
  }
}

const publicLibrary = [
  {
    category: "destination",
    name: "Serengeti National Park",
    location: "Mara & Seronera, Tanzania",
    description:
      "Endless plains famed for the Great Migration, big cats and year-round game viewing. Best explored over several nights with a private guide.",
    inclusions: "Park entry and conservancy fees quoted separately per itinerary.",
    durationMinutes: null,
  },
  {
    category: "destination",
    name: "Ngorongoro Crater",
    location: "Ngorongoro Conservation Area, Tanzania",
    description:
      "A collapsed volcanic caldera sheltering one of Africa’s densest wildlife populations, including black rhino, lion and flamingo.",
    inclusions: "Crater service fees quoted separately per vehicle and day.",
    durationMinutes: null,
  },
  {
    category: "destination",
    name: "Tarangire National Park",
    location: "Manyara Region, Tanzania",
    description: "Baobab-studded savannah known for large elephant herds and dry-season concentrations of wildlife.",
    inclusions: null,
    durationMinutes: null,
  },
  {
    category: "destination",
    name: "Stone Town, Zanzibar",
    location: "Zanzibar City, Tanzania",
    description: "UNESCO-listed historic quarter of winding lanes, carved doors, markets and Swahili coastal architecture.",
    inclusions: null,
    durationMinutes: null,
  },
  {
    category: "destination",
    name: "Ruaha National Park",
    location: "Iringa Region, Tanzania",
    description: "Tanzania’s largest national park, remote and quiet, with strong predator populations and rugged river scenery.",
    inclusions: null,
    durationMinutes: null,
  },
  {
    category: "activity",
    name: "Hot air balloon safari at dawn",
    location: "Serengeti",
    description:
      "Sunrise flight over the plains followed by a bush breakfast. Weather dependent; usually booked well ahead.",
    inclusions: "Flight, bush breakfast and transfers as contracted with the balloon operator.",
    durationMinutes: 240,
  },
  {
    category: "activity",
    name: "Full-day Ngorongoro Crater game drive",
    location: "Ngorongoro",
    description: "Descend into the crater with a picnic lunch for a full day of game viewing.",
    inclusions: "Guide, vehicle, picnic lunch; crater fees quoted separately.",
    durationMinutes: 480,
  },
  {
    category: "activity",
    name: "Maasai village cultural visit",
    location: "Ngorongoro highlands",
    description: "Guided visit to a Maasai community arranged directly with the village; respectful, small-group format.",
    inclusions: null,
    durationMinutes: 120,
  },
  {
    category: "activity",
    name: "Stone Town heritage walk",
    location: "Zanzibar",
    description: "Walking tour of Stone Town’s history, architecture and markets with a licensed local guide.",
    inclusions: null,
    durationMinutes: 180,
  },
  {
    category: "activity",
    name: "Spice farm tour",
    location: "Zanzibar",
    description: "Visit a working spice farm to see cloves, vanilla, cinnamon and pepper growing, with tastings.",
    inclusions: null,
    durationMinutes: 150,
  },
  {
    category: "accommodation",
    name: "Serengeti safari lodge (central)",
    location: "Seronera, Serengeti",
    description:
      "Representative full-service lodge in the central Serengeti. Confirm the actual property, room type and season rates per trip.",
    inclusions: "Room and meals as per contracted meal plan.",
    durationMinutes: null,
  },
  {
    category: "accommodation",
    name: "Ngorongoro rim lodge",
    location: "Ngorongoro Crater rim",
    description: "Representative crater-rim property with views into the caldera. Confirm the actual property per trip.",
    inclusions: null,
    durationMinutes: null,
  },
  {
    category: "accommodation",
    name: "Zanzibar beach hotel",
    location: "East coast, Zanzibar",
    description: "Representative beachfront hotel on Zanzibar’s east coast. Confirm the actual property per trip.",
    inclusions: null,
    durationMinutes: null,
  },
  {
    category: "vehicle",
    name: "4x4 Land Cruiser with pop-up roof",
    location: "Northern Tanzania",
    description: "Private safari vehicle for game drives. Quoted per vehicle per day including fuel and driver-guide.",
    inclusions: null,
    durationMinutes: null,
  },
  {
    category: "guide",
    name: "English-speaking driver-guide",
    location: "Tanzania",
    description: "Licensed driver-guide. Quoted per day; other languages available on request.",
    inclusions: null,
    durationMinutes: null,
  },
  {
    category: "experience",
    name: "Sundowner on the plains",
    location: "Serengeti",
    description: "Evening drinks and light bites set up in a scenic spot, arranged with the camp or lodge.",
    inclusions: null,
    durationMinutes: 90,
  },
];

async function main() {
  await seedPlans();
  const helpGuidesCreated = await ensureHelpSeeded();
  const tutorialsCreated = await ensureTutorialsSeeded();
  const passwordHash = await bcrypt.hash("safari1234", 12);

  const operator = await prisma.operator.upsert({
    where: { slug: "serengeti-trails" },
    update: {
      name: "Serengeti Trails Co.",
      email: "hello@serengeti-trails.co",
      phone: "+255 700 000 000",
      website: "https://serengeti-trails.co",
      address: "Arusha, Tanzania",
      brandColor: "#1E3A2F",
      currency: "USD",
      taxRatePct: 0,
      taxInclusive: false,
      defaultMarkupPct: 20,
      depositPct: 30,
      workflowJson: JSON.stringify({
        acceptanceCreatesBooking: true,
        requiresDepositBeforeConfirm: true,
        proposalValidityDays: 14,
      }),
    },
    create: {
      name: "Serengeti Trails Co.",
      slug: "serengeti-trails",
      email: "hello@serengeti-trails.co",
      phone: "+255 700 000 000",
      website: "https://serengeti-trails.co",
      address: "Arusha, Tanzania",
      brandColor: "#1E3A2F",
      currency: "USD",
      taxRatePct: 0,
      taxInclusive: false,
      defaultMarkupPct: 20,
      depositPct: 30,
      workflowJson: JSON.stringify({
        acceptanceCreatesBooking: true,
        requiresDepositBeforeConfirm: true,
        proposalValidityDays: 14,
      }),
    },
  });

  await prisma.user.upsert({
    where: { email: "demo@serengeti-trails.co" },
    update: {
      name: "Amina Kessy",
      passwordHash,
      operatorId: operator.id,
    },
    create: {
      email: "demo@serengeti-trails.co",
      name: "Amina Kessy",
      passwordHash,
      role: "OPERATOR",
      operatorId: operator.id,
    },
  });

  await prisma.libraryItem.deleteMany({ where: { isPublic: true, operatorId: null } });
  await prisma.libraryItem.createMany({
    data: publicLibrary.map((item) => ({
      operatorId: null,
      isPublic: true,
      active: true,
      name: item.name,
      category: item.category,
      location: item.location,
      description: item.description,
      inclusions: item.inclusions,
      durationMinutes: item.durationMinutes,
      price: null,
      currency: "USD",
    })),
  });

  console.log("Seed complete.");
  console.log("Operator: Serengeti Trails Co. (serengeti-trails)");
  console.log("Login: demo@serengeti-trails.co / safari1234");
  console.log(`Public library items: ${publicLibrary.length}`);
  console.log(`Subscription plans: ${await prisma.plan.count()} (catalogue seeded, existing rows untouched)`);
  console.log(`Help guides: ${await prisma.helpGuide.count()} (${helpGuidesCreated} created by this run; existing guides untouched)`);
  console.log(`Tutorials: ${await prisma.tutorial.count()} (${tutorialsCreated} created by this run; existing lessons untouched)`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
