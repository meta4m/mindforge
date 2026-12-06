/** Tiny DOM builder used by all views (no framework). */

type AttrValue =
  | string
  | number
  | boolean
  | EventListenerOrEventListenerObject;

type Attrs = Record<string, AttrValue>;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Attrs,
  ...children: Array<HTMLElement | Node | string | null | undefined | false>
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (typeof v === "function") {
        // "onClick" -> "click", "onKeydown" -> "keydown", …
        const evt = k.startsWith("on") ? k.slice(2).toLowerCase() : k;
        node.addEventListener(evt, v);
      } else if (k === "value" && v !== "" && v !== false) {
        (node as HTMLInputElement).value = String(v);
      } else if (typeof v === "boolean") {
        if (v) node.setAttribute(k, "");
      } else {
        node.setAttribute(k, String(v));
      }
    }
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

/**
 * replaceChildren with null/false/undefined filtering — handy for
 * conditional children (`cond ? el : null`).
 */
export function swap(
  el: Element,
  ...children: Array<HTMLElement | Node | string | null | undefined | false>
): void {
  el.replaceChildren(
    ...children.filter(
      (c): c is string | Node => c !== null && c !== undefined && c !== false,
    ),
  );
}
