/**
 * components/blocks/cta.tsx
 * Customise per project.
 */

interface CtaProps {
  props: {
    heading: string;
    body?:   string;
    buttons: { label: string; href: string; variant?: "primary" | "secondary" | "ghost" }[];
  };
}

export function Cta({ props }: CtaProps) {
  return (
    <section className="container mx-auto px-4 py-20 text-center">
      <h2 className="text-3xl font-bold tracking-tight">{props.heading}</h2>
      {props.body && (
        <p className="mx-auto mt-4 max-w-xl text-muted-foreground">{props.body}</p>
      )}
      {props.buttons.length > 0 && (
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {props.buttons.map((btn, i) => (
            <a
              key={i}
              href={btn.href}
              className={
                btn.variant === "secondary"
                  ? "inline-flex items-center rounded-md border px-6 py-3 text-sm font-medium hover:bg-muted"
                  : "inline-flex items-center rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              }
            >
              {btn.label}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}