/** Prebuilt Leitner decks seeded on first launch. */
export interface SeedDeck {
  name: string;
  cards: Array<[prompt: string, answer: string]>;
}

export const seedDecks: SeedDeck[] = [
  {
    name: "World Trivia",
    cards: [
      ["What is the largest ocean on Earth?", "The Pacific Ocean"],
      ["What is the capital of Japan?", "Tokyo"],
      ["Which planet has the most confirmed moons?", "Saturn"],
      ["What is the currency of Japan?", "The yen"],
      ["Mount Everest sits on the border of which two countries?", "Nepal and China"],
      ["How many continents are there by the 7-continent convention?", "Seven"],
      ["Which country built the Great Wall?", "China"],
      ["Which is the world's largest hot desert?", "The Sahara"],
      ["What is the smallest country in the world by area?", "Vatican City"],
      ["Which river flows through Cairo?", "The Nile"],
    ],
  },
  {
    name: "Science Definitions",
    cards: [
      ["Define photosynthesis.", "Plants convert light energy into chemical energy (glucose) using CO₂ and water."],
      ["State Newton's first law.", "An object stays at rest or in uniform motion unless acted on by a net force."],
      ["What do mitochondria do?", "They produce the cell's energy (ATP) — the 'powerhouse of the cell'."],
      ["What is gravity?", "The mutual attraction between masses."],
      ["What does the pH scale measure?", "How acidic or basic a solution is."],
      ["Define kinetic energy.", "The energy an object has due to its motion."],
      ["What is evaporation?", "Liquid molecules escaping to gas at the surface, below the boiling point."],
      ["What is the cell membrane?", "The boundary that controls what enters and leaves the cell."],
    ],
  },
  {
    name: "Numbers & Facts",
    cards: [
      ["How many seconds are in a day?", "86,400"],
      ["How many degrees are in a full circle?", "360"],
      ["What is π to three decimal places?", "3.142"],
      ["Rough speed of light?", "300,000 km/s (≈ 299,792 km/s)"],
      ["How many bits in a byte?", "8"],
      ["How many bones does a newborn human have?", "Around 300 (fusing to 206 in adults)"],
      ["How many standard time zones exist?", "24 (UTC−12 to UTC+14)"],
      ["Boiling point of water at sea level?", "100 °C / 212 °F"],
    ],
  },
  {
    name: "Vocabulary",
    cards: [
      ["Ephemeral", "Lasting a very short time; transitory"],
      ["Meticulous", "Showing great attention to detail; precise"],
      ["Ubiquitous", "Present, appearing, or found everywhere"],
      ["Candid", "Frank and unreserved; honest without constraint"],
      ["Eloquent", "Fluent, persuasive, and forceful in speech or writing"],
      ["Resilient", "Able to recover quickly from difficulties; tough"],
      ["Pragmatic", "Practical, concerned with getting results over ideals"],
      ["Lucid", "Clear and easily understood; expressing a clear mind"],
      ["Amiable", "Friendly, pleasant, good-natured"],
      ["Tenacious", "Holding firmly to something; not easily abandoned"],
    ],
  },
];
