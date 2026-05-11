/**
 * components/billing/manage-subscription-button.tsx
 *
 * "Manage billing" button that opens the Stripe Billing Portal.
 * Drop this into your dashboard or account settings page.
 *
 * Usage:
 *   <ManageSubscriptionButton />
 *   <ManageSubscriptionButton returnPath="/dashboard/settings" label="Manage plan" />
 */

"use client";

import { useTransition }          from "react";
import { CreditCard, Loader2 }    from "lucide-react";
import { toast }                  from "sonner";
import { Button }                 from "@/components/ui/button";
import { createPortalSession }    from "@/lib/cms/billing.actions";

interface ManageSubscriptionButtonProps {
  returnPath?: string;
  label?:      string;
  variant?:    React.ComponentProps<typeof Button>["variant"];
  size?:       React.ComponentProps<typeof Button>["size"];
}

export function ManageSubscriptionButton({
  returnPath = "/dashboard",
  label      = "Manage billing",
  variant    = "outline",
  size       = "sm",
}: ManageSubscriptionButtonProps) {
  const [isPending, startTransition] = useTransition();

  function handleManage() {
    startTransition(async () => {
      const result = await createPortalSession({ returnPath });

      if (!result.success) {
        toast.error(result.error ?? "Could not open billing portal. Please try again.");
        return;
      }

      window.location.href = result.data.url;
    });
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleManage}
      disabled={isPending}
    >
      {isPending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <CreditCard className="mr-2 h-4 w-4" />
      )}
      {label}
    </Button>
  );
}