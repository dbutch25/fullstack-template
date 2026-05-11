/**
 * components/blocks/faq.tsx
 * Customise per project. Uses native <details> for zero-dependency accordion.
 */

interface FaqProps {
  props: {
    heading?: string;
    items:    { question: string; answer: string }[];
  };
}

export function Faq({ props }: FaqProps) {
  return (
    <section className="container mx-auto max-w-3xl px-4 py-16">
      {props.heading && (
        <h2 className="mb-10 text-3xl font-bold tracking-tight">{props.heading}</h2>
      )}
      <div className="space-y-4">
        {props.items.map((item, i) => (
          <details key={i} className="group rounded-lg border px-5 py-4">
            <summary className="flex cursor-pointer items-center justify-between font-medium">
              {item.question}
              <span className="ml-4 shrink-0 text-muted-foreground transition group-open:rotate-180">
                ↓
              </span>
            </summary>
            <p className="mt-3 text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}