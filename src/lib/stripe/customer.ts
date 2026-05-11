/**
 * lib/stripe/customer.ts  (server-only)
 *
 * Creates a Stripe customer for a user on first checkout, or retrieves the
 * existing one. Saves the customer ID back to the database.
 *
 * We create customers lazily (not on sign-up) so users who never need billing
 * don't generate Stripe customer records.
 */

import "server-only";
import { prisma }  from "@/lib/db";
import { stripe }  from "@/lib/stripe";

/**
 * Returns the Stripe customer ID for a user, creating one if it doesn't exist.
 *
 * @param userId  The user's database ID.
 * @param email   The user's email address (used when creating the customer).
 * @param name    The user's display name (used when creating the customer).
 */
export async function createOrRetrieveCustomer(opts: {
  userId: string;
  email:  string;
  name?:  string;
}): Promise<string> {
  const { userId, email, name } = opts;

  // Check if we already have a Stripe customer ID
  const user = await prisma.user.findUniqueOrThrow({
    where:  { id: userId },
    select: { stripeCustomerId: true },
  });

  if (user.stripeCustomerId) {
    return user.stripeCustomerId;
  }

  // Create a new Stripe customer
  const customer = await stripe.customers.create({
    email,
    name:     name ?? undefined,
    metadata: { userId },       // lets us look up the user from a Stripe event
  });

  // Save the customer ID to the database
  await prisma.user.update({
    where: { id: userId },
    data:  { stripeCustomerId: customer.id },
  });

  return customer.id;
}