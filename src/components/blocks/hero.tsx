/**
 * components/blocks/hero.tsx
 * Customise per project — props shape is defined in lib/blocks/registry.ts
 */

interface HeroProps {
  props: {
    eyebrow?:      string;
    heading:       string;
    subheading?:   string;
    ctaLabel?:     string;
    ctaHref?:      string;
    imagePublicId?: string;
    variant?:      "centered" | "split" | "minimal";
  };
}

export function Hero({ props }: HeroProps) {
  return (
    <section className="container mx-auto px-4 py-24 text-center">
      {props.eyebrow && (
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          {props.eyebrow}
        </p>
      )}
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
        {props.heading}
      </h1>
      {props.subheading && (
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          {props.subheading}
        </p>
      )}
      {props.ctaLabel && props.ctaHref && (
        <div className="mt-10">
          <a
            href={props.ctaHref}
            className="inline-flex items-center rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90"
          >
            {props.ctaLabel}
          </a>
        </div>
      )}
    </section>
  );
}