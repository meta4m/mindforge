/** Keyboard helpers shared by the app shell and modules. */

/** True when the event comes from a field where typing should win. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el?.closest?.("input, textarea, select, [contenteditable='true']");
}
