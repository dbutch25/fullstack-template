/**
 * lib/validations/content-type.ts
 *
 * Two things live here:
 *
 * 1. FieldDefinition — the Zod schema for a field *definition* (what the admin
 *    saves when building a custom content type or form).
 *
 * 2. buildContentEntrySchema / buildFormSubmissionSchema — functions that take
 *    an array of FieldDefinitions and produce a *runtime* Zod schema that
 *    validates actual data entered by editors or site visitors.
 *
 * This is how "dynamic" validation works without storing Zod schemas in the DB:
 *   - The DB stores the field definitions (a JSON array).
 *   - At write time, we rebuild the Zod schema from those definitions and validate.
 *   - If validation passes, we persist the data.
 */

import { z } from "zod";

// ── Shared base ───────────────────────────────────────────────────────────────

const BaseField = z.object({
  key: z
    .string()
    .min(1)
    .max(50)
    .regex(
      /^[a-z][a-zA-Z0-9_]*$/,
      "Must start with a lowercase letter and contain only letters, numbers, and underscores",
    ),
  label:       z.string().min(1).max(100),
  description: z.string().max(300).optional(),
  required:    z.boolean().default(false),
});

// ── Content type field definitions ────────────────────────────────────────────

export const FieldDefinition = z.discriminatedUnion("type", [
  BaseField.extend({
    type:      z.literal("text"),
    maxLength: z.number().int().positive().optional(),
    multiline: z.boolean().default(false),
    placeholder: z.string().max(200).optional(),
  }),
  BaseField.extend({
    type: z.literal("richText"),
  }),
  BaseField.extend({
    type:    z.literal("number"),
    min:     z.number().optional(),
    max:     z.number().optional(),
    integer: z.boolean().default(false),
  }),
  BaseField.extend({
    type: z.literal("boolean"),
  }),
  BaseField.extend({
    type:        z.literal("date"),
    includeTime: z.boolean().default(false),
  }),
  BaseField.extend({
    type: z.literal("email"),
    placeholder: z.string().max(200).optional(),
  }),
  BaseField.extend({
    type: z.literal("url"),
    placeholder: z.string().max(200).optional(),
  }),
  BaseField.extend({
    type:     z.literal("select"),
    options:  z.array(z.object({ value: z.string(), label: z.string() })).min(1),
    multiple: z.boolean().default(false),
  }),
  BaseField.extend({
    type:         z.literal("media"),
    resourceType: z.enum(["image", "video", "raw"]).default("image"),
    multiple:     z.boolean().default(false),
  }),
  BaseField.extend({
    type:             z.literal("reference"),
    contentTypeSlug:  z.string().min(1),
    multiple:         z.boolean().default(false),
  }),
]);

export type FieldDefinition  = z.infer<typeof FieldDefinition>;
export const ContentTypeSchema = z.array(FieldDefinition).max(100);

// ── Build a runtime Zod schema from field definitions ─────────────────────────

export function buildContentEntrySchema(fields: FieldDefinition[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    let schema: z.ZodTypeAny;

    switch (field.type) {
      case "text": {
        let s = z.string();
        if (field.maxLength) s = s.max(field.maxLength);
        schema = s;
        break;
      }
      case "richText":
        schema = z.any();
        break;
      case "number": {
        let n = z.number();
        if (field.integer) n = n.int();
        if (field.min !== undefined) n = n.min(field.min);
        if (field.max !== undefined) n = n.max(field.max);
        schema = n;
        break;
      }
      case "boolean":
        schema = z.boolean();
        break;
      case "date":
        schema = z.string().datetime();
        break;
      case "email":
        schema = z.string().email();
        break;
      case "url":
        schema = z.string().url();
        break;
      case "select": {
        const values = field.options.map((o) => o.value) as [string, ...string[]];
        const single = z.enum(values);
        schema = field.multiple ? z.array(single) : single;
        break;
      }
      case "media":
        schema = field.multiple ? z.array(z.string()) : z.string();
        break;
      case "reference":
        schema = field.multiple ? z.array(z.string()) : z.string();
        break;
    }

    shape[field.key] = field.required
      ? schema
      : schema.optional().nullable();
  }

  return z.object(shape);
}

// ── Form field definitions ────────────────────────────────────────────────────
// Forms use a subset of fields — only types that make sense as HTML inputs.

export const FormFieldDefinition = z.discriminatedUnion("type", [
  BaseField.extend({
    type:        z.literal("text"),
    placeholder: z.string().optional(),
  }),
  BaseField.extend({
    type:        z.literal("textarea"),
    placeholder: z.string().optional(),
    rows:        z.number().int().min(2).max(20).default(4),
  }),
  BaseField.extend({
    type:        z.literal("email"),
    placeholder: z.string().optional(),
  }),
  BaseField.extend({
    type:        z.literal("tel"),
    placeholder: z.string().optional(),
  }),
  BaseField.extend({
    type: z.literal("number"),
    min:  z.number().optional(),
    max:  z.number().optional(),
  }),
  BaseField.extend({
    type: z.literal("checkbox"),
  }),
  BaseField.extend({
    type:    z.literal("select"),
    options: z.array(z.object({ value: z.string(), label: z.string() })).min(1),
  }),
  BaseField.extend({
    type:    z.literal("radio"),
    options: z.array(z.object({ value: z.string(), label: z.string() })).min(1),
  }),
]);

export type FormFieldDefinition = z.infer<typeof FormFieldDefinition>;
export const FormFieldsSchema   = z.array(FormFieldDefinition).min(1).max(50);

// ── Build a runtime Zod schema from form field definitions ────────────────────

export function buildFormSubmissionSchema(fields: FormFieldDefinition[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    let schema: z.ZodTypeAny;

    switch (field.type) {
      case "text":
      case "textarea":
        schema = z.string();
        break;
      case "email":
        schema = z.string().email();
        break;
      case "tel":
        schema = z.string();
        break;
      case "number": {
        let n = z.coerce.number();
        if (field.min !== undefined) n = n.min(field.min);
        if (field.max !== undefined) n = n.max(field.max);
        schema = n;
        break;
      }
      case "checkbox":
        schema = z.coerce.boolean();
        break;
      case "select":
      case "radio": {
        const values = field.options.map((o) => o.value) as [string, ...string[]];
        schema = z.enum(values);
        break;
      }
    }

    // Optional fields accept empty strings too (common in HTML forms)
    shape[field.key] = field.required
      ? schema
      : schema.optional().or(z.literal(""));
  }

  return z.object(shape);
}