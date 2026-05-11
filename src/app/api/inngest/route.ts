/**
 * app/api/inngest/route.ts
 *
 * Inngest serve handler for Next.js App Router.
 *
 * This single route handles:
 *   GET  /api/inngest  — Inngest dev server introspection (local dev only)
 *   POST /api/inngest  — Inngest Cloud event delivery (production)
 *   PUT  /api/inngest  — Inngest Cloud sync (deploys new function list)
 *
 * Environment variables required:
 *   INNGEST_EVENT_KEY   — from Inngest dashboard → your app → Event Keys
 *   INNGEST_SIGNING_KEY — from Inngest dashboard → your app → Signing Key
 *
 * Local dev:
 *   npx inngest-cli@latest dev
 *   Then visit http://localhost:8288 to see the Inngest dashboard.
 */

import { serve } from "inngest/next";
import { inngest, functions } from "@/lib/inngest";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions,
});
