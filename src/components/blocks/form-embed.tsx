/**
 * components/blocks/form-embed.tsx
 * Renders a Form record inline. Wire up submitForm action per project.
 */

interface FormEmbedProps {
  props: {
    formId:       string;
    heading?:     string;
    description?: string;
  };
}

export function FormEmbed({ props }: FormEmbedProps) {
  return (
    <section className="container mx-auto max-w-xl px-4 py-16">
      {props.heading && (
        <h2 className="mb-2 text-2xl font-bold">{props.heading}</h2>
      )}
      {props.description && (
        <p className="mb-8 text-muted-foreground">{props.description}</p>
      )}
      {/* TODO: fetch form fields by props.formId and render dynamically */}
      <div className="rounded-lg border p-6 text-sm text-muted-foreground">
        Form embed — ID: <code>{props.formId}</code>
      </div>
    </section>
  );
}