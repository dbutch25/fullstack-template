/**
 * components/blocks/rich-text.tsx
 *
 * Renders TipTap JSON content. Install @tiptap/react + extensions and
 * replace the stub renderer with a proper TipTap EditorContent display.
 */

interface RichTextProps {
  props?: {
    content:  unknown;
    maxWidth?: "prose" | "full";
  };
  // Also callable directly with content (used by blog post page)
  content?: unknown;
}

export function RichText({ props, content }: RichTextProps) {
  const doc     = props?.content ?? content;
  const maxWidth = props?.maxWidth ?? "prose";

  // TODO: replace with @tiptap/react EditorContent (read-only) per project
  return (
    <div className={`container mx-auto px-4 py-8 ${maxWidth === "prose" ? "max-w-3xl" : "max-w-none"}`}>
      <div className="prose prose-neutral dark:prose-invert max-w-none">
        {/* Placeholder — swap for TipTap renderer */}
        <pre className="whitespace-pre-wrap text-sm text-muted-foreground">
          {JSON.stringify(doc, null, 2)}
        </pre>
      </div>
    </div>
  );
}