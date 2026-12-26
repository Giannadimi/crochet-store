import { Fragment, type ReactNode } from "react";

/** A text whose {placeholders} are links, bold words or icons. */
export function Rich({ text, vars }: { text: string; vars: Record<string, ReactNode> }) {
  return text.split(/\{(\w+)\}/).map((part, i) => <Fragment key={i}>{i % 2 ? vars[part] : part}</Fragment>);
}
