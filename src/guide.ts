import { h } from "./dom";

export interface Reference {
  /** Short citation shown as the link text. */
  label: string;
  url: string;
}

/**
 * Plain-English research note with a short, verifiable reference list.
 * Used at the bottom of each module's "How it works" panel.
 */
export function researchBlock(
  summary: string,
  refs: Reference[],
): HTMLElement {
  return h("div", { class: "research-block" },
    h("p", {},
      h("strong", {}, "What the research says. "),
      summary),
    h("ul", { class: "guide-refs" },
      ...refs.map((r) =>
        h("li", {},
          h("a", {
            href: r.url,
            target: "_blank",
            rel: "noopener noreferrer",
          }, r.label)))));
}
