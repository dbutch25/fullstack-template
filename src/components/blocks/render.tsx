/**
 * components/blocks/render.tsx
 *
 * Renders an ordered array of Block objects.
 * Used by the public CMS page route: app/(marketing)/[slug]/page.tsx
 *
 * Adding a new block type:
 *   1. Define its schema in lib/blocks/registry.ts
 *   2. Create its React component in components/blocks/<type>.tsx
 *   3. Add it to the RENDERERS map below
 */

import type { Block } from "@/lib/blocks/registry";
import { Hero }        from "./hero";
import { RichText }    from "./rich-text";
import { ImageBlock }  from "./image";
import { ImageGrid }   from "./image-grid";
import { Cta }         from "./cta";
import { Faq }         from "./faq";
import { FormEmbed }   from "./form-embed";
import { Spacer }      from "./spacer";

// ── Renderer map ─────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const RENDERERS: Record<string, React.ComponentType<{ props: any }>> = {
  hero:        Hero,
  rich_text:   RichText,
  image:       ImageBlock,
  image_grid:  ImageGrid,
  cta:         Cta,
  faq:         Faq,
  form_embed:  FormEmbed,
  spacer:      Spacer,
};

// ── BlockRenderer ─────────────────────────────────────────────────────────────

interface BlockRendererProps {
  blocks: Block[];
}

export function BlockRenderer({ blocks }: BlockRendererProps) {
  if (!blocks?.length) return null;

  return (
    <div className="flex flex-col">
      {blocks.map((block) => {
        const Renderer = RENDERERS[block.type];

        if (!Renderer) {
          if (process.env.NODE_ENV === "development") {
            console.warn(`[BlockRenderer] No renderer for block type: "${block.type}"`);
          }
          return null;
        }

        return (
          <section key={block.id} data-block-type={block.type}>
            <Renderer props={block.props} />
          </section>
        );
      })}
    </div>
  );
}