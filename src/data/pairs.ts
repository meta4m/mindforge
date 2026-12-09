/**
 * Paired-associate material: short prompt → answer pairs.
 *
 * Paired-associate learning is one of the classic verbal-memory paradigms:
 * arbitrary pairs are studied, then the first member is shown and the second
 * must be recalled. Gains are strongest for the practiced pairs.
 */

export interface PairSet {
  id: string;
  name: string;
  pairs: Array<[prompt: string, answer: string]>;
}

export const PAIR_SETS: PairSet[] = [
  {
    id: "capitals",
    name: "Countries → capitals",
    pairs: [
      ["Japan", "Tokyo"],
      ["France", "Paris"],
      ["Australia", "Canberra"],
      ["Brazil", "Brasília"],
      ["Canada", "Ottawa"],
      ["Egypt", "Cairo"],
      ["Kenya", "Nairobi"],
      ["Norway", "Oslo"],
      ["India", "New Delhi"],
      ["Mexico", "Mexico City"],
    ],
  },
  {
    id: "spanish",
    name: "Spanish → English",
    pairs: [
      ["la casa", "the house"],
      ["el perro", "the dog"],
      ["la mesa", "the table"],
      ["el libro", "the book"],
      ["la ciudad", "the city"],
      ["el agua", "the water"],
      ["la noche", "the night"],
      ["el amigo", "the friend"],
      ["la ventana", "the window"],
      ["el árbol", "the tree"],
    ],
  },
  {
    id: "elements",
    name: "Elements → symbols",
    pairs: [
      ["Sodium", "Na"],
      ["Potassium", "K"],
      ["Iron", "Fe"],
      ["Copper", "Cu"],
      ["Silver", "Ag"],
      ["Gold", "Au"],
      ["Mercury", "Hg"],
      ["Lead", "Pb"],
      ["Tin", "Sn"],
      ["Tungsten", "W"],
    ],
  },
];
