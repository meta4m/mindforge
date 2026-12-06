export type KimCategory =
  | "everyday"
  | "symbols"
  | "numbers"
  | "animals"
  | "food"
  | "vehicles";

export interface KimItem {
  /** stable id — same as name, safe for set lookups */
  id: string;
  name: string;
  glyph: string;
  cat: KimCategory;
}

const O = (name: string, glyph: string, cat: KimCategory): KimItem => ({
  id: name,
  name,
  glyph,
  cat,
});

export const KIM_CATEGORIES: KimCategory[] = [
  "everyday",
  "symbols",
  "numbers",
  "animals",
  "food",
  "vehicles",
];

export const KIM_OBJECTS: KimItem[] = [
  // everyday
  O("key", "🔑", "everyday"),
  O("book", "📖", "everyday"),
  O("phone", "📱", "everyday"),
  O("cup", "☕", "everyday"),
  O("scissors", "✂️", "everyday"),
  O("umbrella", "☂️", "everyday"),
  O("clock", "⏰", "everyday"),
  O("guitar", "🎸", "everyday"),
  O("bottle", "🧴", "everyday"),
  O("lamp", "💡", "everyday"),
  O("pen", "🖊️", "everyday"),
  O("bag", "🎒", "everyday"),
  O("watch", "⌚", "everyday"),
  O("radio", "📻", "everyday"),
  // symbols / abstract
  O("heart", "❤️", "symbols"),
  O("star", "⭐", "symbols"),
  O("moon", "🌙", "symbols"),
  O("sun", "☀️", "symbols"),
  O("cloud", "☁️", "symbols"),
  O("lightning", "⚡", "symbols"),
  O("snowflake", "❄️", "symbols"),
  O("flower", "🌸", "symbols"),
  O("leaf", "🍃", "symbols"),
  O("tree", "🌲", "symbols"),
  O("wave", "🌊", "symbols"),
  O("diamond", "💎", "symbols"),
  // numbers
  O("zero", "0️⃣", "numbers"),
  O("one", "1️⃣", "numbers"),
  O("two", "2️⃣", "numbers"),
  O("three", "3️⃣", "numbers"),
  O("four", "4️⃣", "numbers"),
  O("five", "5️⃣", "numbers"),
  O("six", "6️⃣", "numbers"),
  O("seven", "7️⃣", "numbers"),
  O("eight", "8️⃣", "numbers"),
  O("nine", "9️⃣", "numbers"),
  // animals
  O("cat", "🐱", "animals"),
  O("dog", "🐶", "animals"),
  O("fish", "🐟", "animals"),
  O("bird", "🐦", "animals"),
  O("frog", "🐸", "animals"),
  O("bee", "🐝", "animals"),
  O("butterfly", "🦋", "animals"),
  O("snake", "🐍", "animals"),
  O("turtle", "🐢", "animals"),
  O("horse", "🐴", "animals"),
  O("elephant", "🐘", "animals"),
  O("penguin", "🐧", "animals"),
  O("shark", "🦈", "animals"),
  O("owl", "🦉", "animals"),
  // food
  O("bread", "🍞", "food"),
  O("cheese", "🧀", "food"),
  O("banana", "🍌", "food"),
  O("carrot", "🥕", "food"),
  O("egg", "🥚", "food"),
  O("honey", "🍯", "food"),
  O("milk", "🥛", "food"),
  O("pizza", "🍕", "food"),
  O("cookie", "🍪", "food"),
  O("grape", "🍇", "food"),
  // vehicles
  O("car", "🚗", "vehicles"),
  O("bus", "🚌", "vehicles"),
  O("plane", "✈️", "vehicles"),
  O("boat", "⛵", "vehicles"),
  O("bike", "🚲", "vehicles"),
  O("rocket", "🚀", "vehicles"),
  O("train", "🚂", "vehicles"),
  O("taxi", "🚕", "vehicles"),
];
