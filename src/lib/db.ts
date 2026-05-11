/**
 * lib/db.ts
 *
 * Prisma 7 client with Prisma Postgres + Accelerate extension.
 *
 * Key points:
 *   - `accelerateUrl` replaces the driver adapter pattern for Prisma Postgres.
 *   - `withAccelerate()` enables connection pooling (automatic) and optional
 *     per-query caching via `cacheStrategy: { ttl, swr }`.
 *   - The global singleton pattern prevents multiple clients during Next.js
 *     hot-reload in development.
 *   - All Prisma enums/types are re-exported for convenience so consumers
 *     only need to import from "@/lib/db".
 *
 * Accelerate cache invalidation example (pair with revalidateTag in actions):
 *   await prisma.$accelerate.invalidate({ tags: [`page:${slug}`] });
 */

import { PrismaClient } from "../generated/prisma/client.js";
import { withAccelerate } from "@prisma/extension-accelerate";
import { env } from "./env";

function createClient() {
  return new PrismaClient({
    accelerateUrl: env.DATABASE_URL,
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  }).$extends(withAccelerate());
}

// ReturnType trick — the extended client has a different type from PrismaClient,
// so we derive the type rather than annotating it manually.
type PrismaClientExtended = ReturnType<typeof createClient>;

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClientExtended;
};

export const prisma: PrismaClientExtended =
  globalForPrisma.prisma ?? createClient();

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Re-export enums and generated types for use across the app
export * from "../generated/prisma/client.js";