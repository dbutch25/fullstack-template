"use client";

/**
 * app/admin/settings/settings-form.tsx
 *
 * Client component that renders all settings sections and submits via
 * server action. Uses react-hook-form + zod for validation.
 */

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTransition } from "react";
import { toast } from "sonner";
import { saveSettings } from "./settings.actions";

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const schema = z.object({
  // General
  siteName: z.string().min(1, "Required"),
  siteTagline: z.string().optional(),
  supportEmail: z.string().email("Must be a valid email").optional().or(z.literal("")),

  // SEO
  seoTitle: z.string().optional(),
  seoDescription: z.string().max(160, "Keep under 160 characters").optional(),
  ogImage: z.string().url("Must be a valid URL").optional().or(z.literal("")),

  // Notifications
  notifyEmails: z.string().optional(), // comma-separated list
});

type FormValues = z.infer<typeof schema>;

interface Props {
  settings: Record<string, string>;
}

export function SettingsForm({ settings }: Props) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      siteName: settings.siteName ?? "",
      siteTagline: settings.siteTagline ?? "",
      supportEmail: settings.supportEmail ?? "",
      seoTitle: settings.seoTitle ?? "",
      seoDescription: settings.seoDescription ?? "",
      ogImage: settings.ogImage ?? "",
      notifyEmails: settings.notifyEmails ?? "",
    },
  });

  function onSubmit(values: FormValues) {
    startTransition(async () => {
      const result = await saveSettings(values);
      if (result.success) {
        toast.success("Settings saved");
      } else {
        toast.error(result.error ?? "Failed to save settings");
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* ── General ──────────────────────────────────────────────────── */}
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">General</h2>
            <p className="text-sm text-muted-foreground">
              Basic information about your site.
            </p>
          </div>
          <FormField
            control={form.control}
            name="siteName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Site name</FormLabel>
                <FormControl>
                  <Input placeholder="Acme Corp" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="siteTagline"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tagline</FormLabel>
                <FormControl>
                  <Input placeholder="Build better, ship faster." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="supportEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Support email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="hello@example.com" {...field} />
                </FormControl>
                <FormDescription>
                  Shown on contact pages and in transactional emails.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <Separator />

        {/* ── SEO ──────────────────────────────────────────────────────── */}
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">SEO defaults</h2>
            <p className="text-sm text-muted-foreground">
              Used as fallbacks when individual pages don&apos;t specify their own.
            </p>
          </div>
          <FormField
            control={form.control}
            name="seoTitle"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default meta title</FormLabel>
                <FormControl>
                  <Input placeholder="Acme Corp — Build better, ship faster." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="seoDescription"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default meta description</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="A short description of your site for search engines."
                    rows={3}
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  {(field.value?.length ?? 0)}/160 characters
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="ogImage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default OG image URL</FormLabel>
                <FormControl>
                  <Input
                    placeholder="https://res.cloudinary.com/…"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Displayed when pages are shared on social media. 1200×630 recommended.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <Separator />

        {/* ── Notifications ─────────────────────────────────────────────── */}
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">Notifications</h2>
            <p className="text-sm text-muted-foreground">
              Email addresses that receive form submission alerts (as a fallback
              when a form doesn&apos;t have its own notification addresses set).
            </p>
          </div>
          <FormField
            control={form.control}
            name="notifyEmails"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notification email addresses</FormLabel>
                <FormControl>
                  <Input
                    placeholder="admin@example.com, team@example.com"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Comma-separated list of email addresses.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
