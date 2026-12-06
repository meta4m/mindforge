declare module "diff-match-patch" {
  export class diff_match_patch {
    diff_main(
      text1: string,
      text2: string,
      checklines1?: boolean,
      checklines2?: boolean
    ): Array<[number, string]>;
    diff_cleanupSemantic(diffs: Array<[number, string]>): void;
    diff_levenshtein(diffs: Array<[number, string]>): number;
  }
}
