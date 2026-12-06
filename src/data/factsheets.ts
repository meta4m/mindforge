/** Short fact sheets for the Blurt Pad read step. */
export interface FactSheet {
  id: string;
  title: string;
  text: string;
}

export const FACT_SHEETS: FactSheet[] = [
  {
    id: "honeybees",
    title: "The Honeybee's Language",
    text:
      "Honeybees communicate food locations with a waggle dance performed on the vertical comb. The bee wiggles along a straight run, and the angle of that run relative to vertical encodes the direction of the food source relative to the sun. The duration of the waggle run encodes distance: a longer wiggle means the source is farther away. For food very close to the hive, bees perform a round dance instead, circling in tight loops. Beyond dance, bees also exchange chemical signals called pheromones. Queen pheromone keeps the colony calm and synchronized; alarm pheromone triggers rapid defensive action. The hive maintains a tight internal temperature around 35 °C, which is critical for brood development. Worker bees live only about six weeks in summer, while the queen can live for several years and lays up to 2,000 eggs per day.",
  },
  {
    id: "brain-memory",
    title: "How the Brain Remembers",
    text:
      "Memory formation begins with encoding: attention determines what sensory information gets stored. The hippocampus, a seahorse-shaped structure on each side of the brain, binds new experiences together and acts as an index for long-term storage. Consolidation — the transfer from fragile short-term memory to durable long-term memory — happens strongly during sleep, especially slow-wave and REM sleep, when the hippocampus replays and weakens its dependence on itself. Emotional events are remembered more vividly because the amygdala tags them with importance. At the cellular level, memory strengthens synapses: frequently used neural connections grow faster and fire more easily. Spaced repetition exploits this: reviewing material at increasing intervals re-encodes it just before it would decay, which is why the Leitner system works.",
  },
  {
    id: "volcanoes",
    title: "Volcanoes 101",
    text:
      "Volcanoes form where magma, molten rock from Earth's mantle, can reach the surface. Most volcanoes sit at plate boundaries: at subduction zones one tectonic plate slides beneath another, melting and feeding thick, gas-rich magma that produces explosive eruptions. Mid-ocean ridges and hotspots also erupt, but with runny basaltic lava. The shape of a volcano depends on magma type: shield volcanoes grow wide and gentle from fluid lava flows, while stratovolcanoes build steep cone shapes from alternating lava and ash layers. Cinder cones are small, steep piles of solidified lava fragments. Eruptions deposit minerals, build new land, and create some of the most fertile soil on Earth. But eruptions are deadly: pyroclastic flows — superheated gas, ash, and rock moving at hundreds of kilometers per hour — are responsible for most volcanic deaths. Humans now monitor volcanoes with gas sensors and GPS to warn populations before major eruptions.",
  },
  {
    id: "coffee",
    title: "Coffee Around the World",
    text:
      "Coffee likely originated in Ethiopia, where a goatherd named Kaldi supposedly noticed his goats becoming energetic after eating red berries. The beans reached the Arabian Peninsula by the 15th century, where they were brewed as a hot drink in coffeehouses that became social and intellectual hubs. Today two species dominate: Arabica, grown at high altitudes, which is smoother and sweeter, and Robusta, which is hardier and much higher in caffeine. Roasting — heating green beans to 180–240 °C — develops thousands of aromatic compounds. Preparation matters as much as origin: espresso forces hot water through finely ground coffee at high pressure, while drip brewing passes it slowly. Coffee is the world's most traded agricultural product, and a single cup contains roughly 95 mg of caffeine, which blocks adenosine receptors to delay the feeling of fatigue.",
  },
  {
    id: "solar-system",
    title: "The Solar System in Brief",
    text:
      "Our solar system formed about 4.6 billion years ago from a collapsing cloud of gas and dust. The Sun holds over 99.8 percent of the system's mass and powers it with nuclear fusion, turning hydrogen into helium. Eight planets orbit it: four small rocky worlds — Mercury, Venus, Earth, Mars — and four gas or ice giants — Jupiter, Saturn, Uranus, Neptune. Between Mars and Jupiter lies the asteroid belt. Beyond Neptune, the Kuiper Belt holds icy bodies, including the dwarf planet Pluto. Light from the Sun takes eight minutes to reach Earth but over four hours to reach Neptune. Earth is the only planet with a stable supply of liquid water and, so far, the only one known to host life. A year on Earth is 365.25 days, which is why we add a leap day every four years.",
  },
];
