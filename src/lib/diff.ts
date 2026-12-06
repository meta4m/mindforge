import { diff_match_patch } from "diff-match-patch";

export type DiffOp = -1 | 0 | 1; // delete, equal, insert
export interface DiffSeg {
  op: DiffOp;
  text: string;
}

/**
 * Char-level diff of two texts, semantic-cleaned, in
 * diff-match-patch op format. `a` = source, `b` = blurt.
 */
export function diffTexts(a: string, b: string): DiffSeg[] {
  const dmp = new diff_match_patch();
  const ops = dmp.diff_main(a, b);
  dmp.diff_cleanupSemantic(ops);
  return ops.map(([op, text]) => ({ op: op as DiffOp, text }));
}

export interface DiffCell {
  text: string;
  cls: "eq" | "del" | "ins";
}

/**
 * Split diff ops into two parallel columns for a side-by-side view:
 * deletions only appear on the left, insertions only on the right.
 */
export function sideBySide(segs: DiffSeg[]): {
  left: DiffCell[];
  right: DiffCell[];
} {
  const left: DiffCell[] = [];
  const right: DiffCell[] = [];
  for (const s of segs) {
    if (s.op === 0) {
      left.push({ text: s.text, cls: "eq" });
      right.push({ text: s.text, cls: "eq" });
    } else if (s.op === -1) {
      left.push({ text: s.text, cls: "del" });
    } else {
      right.push({ text: s.text, cls: "ins" });
    }
  }
  return { left, right };
}
