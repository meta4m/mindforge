/**
 * Memory Palace material: familiar routes with ordered loci, and a pool of
 * vivid, imageable words to place along them.
 *
 * The method of loci is a mnemonic encoding strategy: items are imagined at
 * memorable locations along a well-known route, and the route itself becomes
 * the retrieval cue. Evidence is strongest for memory of the practiced
 * material (near transfer); broad intelligence gains are not established.
 */

export interface PalaceLocus {
  id: string;
  name: string;
}

export interface Palace {
  id: string;
  name: string;
  description: string;
  loci: PalaceLocus[];
}

const L = (id: string, name: string): PalaceLocus => ({ id, name });

export const PALACES: Palace[] = [
  {
    id: "home",
    name: "Your home",
    description: "A walk from the front door to the balcony.",
    loci: [
      L("home-door", "Front door"),
      L("home-hall", "Hallway"),
      L("home-kitchen", "Kitchen"),
      L("home-living", "Living room"),
      L("home-sofa", "Sofa"),
      L("home-shelf", "Bookshelf"),
      L("home-bedroom", "Bedroom"),
      L("home-wardrobe", "Wardrobe"),
      L("home-bathroom", "Bathroom"),
      L("home-balcony", "Balcony"),
    ],
  },
  {
    id: "walk",
    name: "Neighborhood walk",
    description: "Eight stops around the block.",
    loci: [
      L("walk-shop", "Corner shop"),
      L("walk-bus", "Bus stop"),
      L("walk-gate", "Park gate"),
      L("walk-fountain", "Fountain"),
      L("walk-bench", "Park bench"),
      L("walk-bridge", "Stone bridge"),
      L("walk-bakery", "Bakery"),
      L("walk-library", "Library steps"),
    ],
  },
  {
    id: "body",
    name: "Body pegs",
    description: "A short route on yourself, always with you.",
    loci: [
      L("body-head", "Top of your head"),
      L("body-shoulders", "Shoulders"),
      L("body-chest", "Chest"),
      L("body-hands", "Hands"),
      L("body-knees", "Knees"),
      L("body-feet", "Feet"),
    ],
  },
];

/** Concrete, easily visualized nouns. */
export const PALACE_WORDS: string[] = [
  "umbrella",
  "lantern",
  "teapot",
  "violin",
  "anchor",
  "cactus",
  "mirror",
  "compass",
  "ladder",
  "pillow",
  "candle",
  "hammer",
  "globe",
  "basket",
  "whistle",
  "turtle",
  "rocket",
  "mushroom",
  "piano",
  "scarf",
  "drum",
  "feather",
  "helmet",
  "kettle",
  "magnet",
  "needle",
  "onion",
  "parachute",
  "quill",
  "rope",
  "saddle",
  "telescope",
  "toothbrush",
  "trophy",
  "vase",
  "wagon",
  "yarn",
  "zebra",
  "bell",
  "camera",
  "diamond",
  "envelope",
  "fountain",
  "guitar",
  "honey",
  "igloo",
  "jacket",
  "keyboard",
  "lemon",
  "moon",
];
