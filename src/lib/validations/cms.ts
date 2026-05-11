/**
 * lib/validations/cms.ts
 *
 * Write-time Zod schemas used in server actions to validate input
 * before touching the database.
 */

import { z } from "zod";
import { BlocksArraySchema } from "@/lib/blocks/registry";
import { ContentTypeSchema, FormFieldsSchema } from "./content-type";

const slug = z
  .string()
  .min(1)
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers, and hyphens only",
  );

export const SeoSchema = z
  .object({
    title:       z.string().max(70).optional(),
    description: z.string().max(160).optional(),
    ogImage:     z.string().optional(),
    canonical:   z.string().url().optional(),
    noindex:     z.boolean().default(false),
  })
  .optional();

// ── Page ──────────────────────────────────────────────────────────────────────

export const PageCreateSchema = z.object({
  slug,
  title:       z.string().min(1).max(200),
  description: z.string().max(500).optional().nullable(),
  blocks:      BlocksArraySchema.default([]),
  seo:         SeoSchema,
  status:      z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export const PageUpdateSchema = PageCreateSchema.partial().extend({
  id: z.string().min(1),
});

// ── Post ──────────────────────────────────────────────────────────────────────

export const PostCreateSchema = z.object({
  slug,
  title:        z.string().min(1).max(200),
  excerpt:      z.string().max(300).optional().nullable(),
  content:      z.any(),
  coverImageId: z.string().min(1).optional().nullable(),
  categoryId:   z.string().min(1).optional().nullable(),
  tagIds:       z.array(z.string().min(1)).default([]),
  seo:          SeoSchema,
  status:       z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export const PostUpdateSchema = PostCreateSchema.partial().extend({
  id: z.string().min(1),
});

// ── Media ─────────────────────────────────────────────────────────────────────

export const MediaCreateSchema = z.object({
  publicId:     z.string().min(1),
  url:          z.string().url(),
  resourceType: z.enum(["IMAGE", "VIDEO", "RAW"]).default("IMAGE"),
  format:       z.string().optional().nullable(),
  width:        z.number().int().positive().optional().nullable(),
  height:       z.number().int().positive().optional().nullable(),
  bytes:        z.number().int().positive().optional().nullable(),
  alt:          z.string().max(200).optional().nullable(),
  caption:      z.string().max(300).optional().nullable(),
  folder:       z.string().max(120).optional().nullable(),
});

export const MediaUpdateSchema = MediaCreateSchema.partial().extend({
  id: z.string().min(1),
});

// ── Form ──────────────────────────────────────────────────────────────────────

export const FormCreateSchema = z.object({
  slug,
  name:             z.string().min(1).max(120),
  description:      z.string().max(500).optional().nullable(),
  fields:           FormFieldsSchema,
  submitButtonText: z.string().min(1).max(50).default("Submit"),
  successMessage:   z.string().min(1).max(500).default("Thanks! We'll be in touch."),
  notifyEmails:     z.array(z.string().email()).max(10).default([]),
  redirectUrl:      z.string().url().optional().nullable(),
  isEnabled:        z.boolean().default(true),
});

export const FormUpdateSchema = FormCreateSchema.partial().extend({
  id: z.string().min(1),
});

// ── Content type ──────────────────────────────────────────────────────────────

export const ContentTypeCreateSchema = z.object({
  slug,
  name:        z.string().min(1).max(60),
  pluralName:  z.string().min(1).max(60),
  description: z.string().max(500).optional().nullable(),
  icon:        z.string().max(40).optional().nullable(),
  schema:      ContentTypeSchema,
  isPublic:    z.boolean().default(false),
});

export const ContentTypeUpdateSchema = ContentTypeCreateSchema.partial().extend({
  id: z.string().min(1),
});

// ── Content entry ─────────────────────────────────────────────────────────────

export const ContentEntryCreateSchema = z.object({
  contentTypeId: z.string().min(1),
  slug:          slug.optional().nullable(),
  data:          z.record(z.string(), z.unknown()),
  status:        z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});

export const ContentEntryUpdateSchema = ContentEntryCreateSchema.partial().extend({
  id: z.string().min(1),
});

// ── Settings ──────────────────────────────────────────────────────────────────

export const SettingUpsertSchema = z.object({
  key:   z.string().min(1).max(100),
  value: z.unknown(),
});