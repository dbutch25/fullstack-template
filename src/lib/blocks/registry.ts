/**
 * lib/blocks/registry.ts
 *
 * The block system is the core of the page builder.
 * A page's `blocks` column stores an ordered JSON array of blocks.
 * Each block is: { id: string, type: BlockType, props: <type-specific object> }
 *
 * Adding a new block type:
 *   1. Define its Zod schema below (follows the pattern of existing blocks)
 *   2. Add it to the `AnyBlock` discriminated union
 *   3. Add metadata to `blockRegistry`
 *   4. Create its public renderer in components/blocks/<type>.tsx
 *   5. Create its props editor in components/admin/cms/block-props/<type>-props.tsx
 *   6. Map both in their respective index files
 */

import { z } from "zod";

// ── Individual block schemas ───────────────────────────────────────────────────

export const HeroBlockSchema = z.object({
  type: z.literal("hero"),
  props: z.object({
    eyebrow:     z.string().max(80).optional(),
    heading:     z.string().min(1).max(200),
    subheading:  z.string().max(500).optional(),
    ctaLabel:    z.string().max(40).optional(),
    ctaHref:     z.string().max(500).optional(),
    imagePublicId: z.string().optional(),
    variant:     z.enum(["centered", "split", "minimal"]).default("centered"),
  }),
});

export const RichTextBlockSchema = z.object({
  type: z.literal("rich_text"),
  props: z.object({
    // TipTap JSON doc — validated structurally at the editor level, stored as-is
    content:  z.any(),
    maxWidth: z.enum(["prose", "full"]).default("prose"),
  }),
});

export const ImageBlockSchema = z.object({
  type: z.literal("image"),
  props: z.object({
    publicId:    z.string().min(1),
    alt:         z.string().max(200).optional(),
    caption:     z.string().max(300).optional(),
    aspectRatio: z.enum(["auto", "16/9", "4/3", "1/1", "3/4"]).default("auto"),
  }),
});

export const ImageGridBlockSchema = z.object({
  type: z.literal("image_grid"),
  props: z.object({
    columns: z.number().int().min(2).max(4).default(3),
    images:  z.array(
      z.object({
        publicId: z.string().min(1),
        alt:      z.string().max(200).optional(),
        href:     z.string().max(500).optional(),
      }),
    ).min(1).max(20),
  }),
});

export const CtaBlockSchema = z.object({
  type: z.literal("cta"),
  props: z.object({
    heading: z.string().min(1).max(200),
    body:    z.string().max(500).optional(),
    buttons: z.array(
      z.object({
        label:   z.string().min(1).max(40),
        href:    z.string().min(1).max(500),
        variant: z.enum(["primary", "secondary", "ghost"]).default("primary"),
      }),
    ).min(1).max(2),
  }),
});

export const FaqBlockSchema = z.object({
  type: z.literal("faq"),
  props: z.object({
    heading: z.string().max(200).optional(),
    items:   z.array(
      z.object({
        question: z.string().min(1).max(300),
        answer:   z.string().min(1).max(2000),
      }),
    ).min(1).max(50),
  }),
});

export const FormEmbedBlockSchema = z.object({
  type: z.literal("form_embed"),
  props: z.object({
    formId:      z.string().min(1),
    heading:     z.string().max(200).optional(),
    description: z.string().max(500).optional(),
  }),
});

export const SpacerBlockSchema = z.object({
  type: z.literal("spacer"),
  props: z.object({
    size: z.enum(["sm", "md", "lg", "xl"]).default("md"),
  }),
});

// ── Discriminated union + array ───────────────────────────────────────────────

const AnyBlockPayload = z.discriminatedUnion("type", [
  HeroBlockSchema,
  RichTextBlockSchema,
  ImageBlockSchema,
  ImageGridBlockSchema,
  CtaBlockSchema,
  FaqBlockSchema,
  FormEmbedBlockSchema,
  SpacerBlockSchema,
]);

// Every block in the array has a stable `id` for editor keying + drag/drop
export const BlockSchema = z.intersection(
  z.object({ id: z.string().min(1) }),
  AnyBlockPayload,
);

export const BlocksArraySchema = z.array(BlockSchema).max(200);

export type Block     = z.infer<typeof BlockSchema>;
export type BlockType = Block["type"];

// ── Registry metadata ─────────────────────────────────────────────────────────
// Drives the block picker UI — one entry per block type.

export interface BlockMeta {
  type:        BlockType;
  label:       string;
  description: string;
  icon:        string;   // lucide-react icon name
  category:    "layout" | "content" | "media" | "marketing";
  defaultProps: () => object;
}

export const blockRegistry: BlockMeta[] = [
  {
    type:        "hero",
    label:       "Hero",
    description: "Full-width headline section with optional image and CTA",
    icon:        "Presentation",
    category:    "marketing",
    defaultProps: () => ({
      heading: "Your headline here",
      variant: "centered",
    }),
  },
  {
    type:        "rich_text",
    label:       "Rich Text",
    description: "Formatted text with headings, lists, and links",
    icon:        "Type",
    category:    "content",
    defaultProps: () => ({
      content:  { type: "doc", content: [] },
      maxWidth: "prose",
    }),
  },
  {
    type:        "image",
    label:       "Image",
    description: "Single image with optional caption",
    icon:        "Image",
    category:    "media",
    defaultProps: () => ({
      publicId:    "",
      aspectRatio: "auto",
    }),
  },
  {
    type:        "image_grid",
    label:       "Image Grid",
    description: "Multi-column image layout",
    icon:        "LayoutGrid",
    category:    "media",
    defaultProps: () => ({
      columns: 3,
      images:  [],
    }),
  },
  {
    type:        "cta",
    label:       "Call to Action",
    description: "Heading with one or two action buttons",
    icon:        "MousePointerClick",
    category:    "marketing",
    defaultProps: () => ({
      heading: "Ready to get started?",
      buttons: [{ label: "Get started", href: "/", variant: "primary" }],
    }),
  },
  {
    type:        "faq",
    label:       "FAQ",
    description: "Expandable question and answer list",
    icon:        "HelpCircle",
    category:    "content",
    defaultProps: () => ({
      heading: "Frequently asked questions",
      items:   [{ question: "", answer: "" }],
    }),
  },
  {
    type:        "form_embed",
    label:       "Embedded Form",
    description: "Embed a form created in the Forms section",
    icon:        "FormInput",
    category:    "marketing",
    defaultProps: () => ({
      formId: "",
    }),
  },
  {
    type:        "spacer",
    label:       "Spacer",
    description: "Vertical whitespace between blocks",
    icon:        "AlignVerticalSpaceAround",
    category:    "layout",
    defaultProps: () => ({
      size: "md",
    }),
  },
];

// Lookup helper used by the editor and renderer
export const blockMeta: Record<BlockType, BlockMeta> = Object.fromEntries(
  blockRegistry.map((b) => [b.type, b]),
) as Record<BlockType, BlockMeta>;