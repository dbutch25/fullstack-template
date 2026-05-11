/**
 * components/blocks/spacer.tsx
 */

const SIZE_MAP = { sm: "h-8", md: "h-16", lg: "h-24", xl: "h-40" } as const;

interface SpacerProps {
  props: { size?: keyof typeof SIZE_MAP };
}

export function Spacer({ props }: SpacerProps) {
  return <div className={SIZE_MAP[props.size ?? "md"]} aria-hidden />;
}