import type { ReactNode } from "react";

export type PerDeviceKeys = readonly [desktop: string, tablet: string, mobile: string];

/**
 * Renders a piece of text once when every device shows the same words (the
 * normal case), and once per device when they differ. The container width,
 * through the `<prefix>__v--*` rules in the stylesheet (heroCore/css
 * `sharedWordsCss`), decides which one is visible; the others are
 * `display: none`, so assistive technology only ever meets one.
 */
export function PerDevice({ keys, prefix, children }: { keys: PerDeviceKeys; prefix: string; children: (index: 0 | 1 | 2) => ReactNode }) {
  const [desktop, tablet, mobile] = keys;
  if (desktop === tablet && tablet === mobile) return <>{children(0)}</>;
  return (
    <>
      <span className={`${prefix}__v ${prefix}__v--d`}>{children(0)}</span>
      <span className={`${prefix}__v ${prefix}__v--t`}>{children(1)}</span>
      <span className={`${prefix}__v ${prefix}__v--m`}>{children(2)}</span>
    </>
  );
}
