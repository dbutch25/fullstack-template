/**
 * Seed script — creates only the bare minimum for a fresh install.
 * All CMS content (pages, posts, forms, etc.) is created by the client
 * through the admin panel.
 *
 * Usage:
 *   npm run db:seed
 *
 * After seeding:
 *   1. npm run dev
 *   2. Sign up at /sign-up
 *   3. npm run db:promote -- your@email.com
 */

import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { withAccelerate } from "@prisma/extension-accelerate";

const prisma = new PrismaClient({
  accelerateUrl: process.env.DATABASE_URL,
}).$extends(withAccelerate());

async function main() {
  console.log("🌱  Seeding…");

  // Default site settings — update these values in Admin → Settings,
  // or pre-fill them here before handing off to the client.
  await prisma.setting.upsert({
    where: { key: "site" },
    create: {
      key: "site",
      value: {
        name: "My Site",
        description: "",
        logoPublicId: null,
      },
    },
    update: {},
  });

  await prisma.setting.upsert({
    where: { key: "social" },
    create: {
      key: "social",
      value: {
        twitter: "",
        github: "",
        linkedin: "",
        instagram: "",
      },
    },
    update: {},
  });

  console.log("✅  Done.\n");
  console.log("   Next steps:");
  console.log("   1. npm run dev");
  console.log("   2. Sign up at http://localhost:3000/sign-up");
  console.log("   3. npm run db:promote -- your@email.com");
}

main()
  .catch((err) => {
    console.error("❌  Seed failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());