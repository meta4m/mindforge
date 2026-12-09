/**
 * Two-tone vector art for each practice: a line drawing plus one filled
 * shape tinted with the module color. Used on dashboard cards and page
 * headers; purely decorative.
 */

interface ArtPath {
  d: string;
  /** Filled with the module color instead of stroked. */
  fill?: boolean;
}

const ART: Record<string, ArtPath[]> = {
  // A tray of objects where one has been noticed.
  kims: [
    { d: "M4 4h6v6H4z" },
    { d: "M4 14h6v6H4z" },
    { d: "M14 14h6v6h-6z" },
    { d: "M14 4h6v6h-6z", fill: true },
  ],
  // A stack of cards with a review clock.
  leitner: [
    { d: "M9 3h9a2 2 0 0 1 2 2v9" },
    { d: "M6 7h9a2 2 0 0 1 2 2v9" },
    { d: "M4 11h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z", fill: true },
    { d: "M18 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" },
    { d: "M18 16.5V18l1 1" },
  ],
  // A speech bubble with the text you manage to bring back.
  blurt: [
    { d: "M6 5h12a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H10l-3 3v-3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" },
    { d: "M8 9h8" },
    { d: "M8 12h5" },
    { d: "M16 11.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z", fill: true },
  ],
  // A classical route of rooms with a door at the end.
  palace: [
    { d: "M3 10l9-6 9 6" },
    { d: "M3 21h18" },
    { d: "M5 10v11" },
    { d: "M9 10v11" },
    { d: "M15 10v11" },
    { d: "M19 10v11" },
    { d: "M10.5 21v-5a1.5 1.5 0 0 1 3 0v5z", fill: true },
  ],
  // Two cards bound together.
  pairs: [
    { d: "M4 5h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" },
    { d: "M10 3h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H10" },
    { d: "M8 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", fill: true },
    { d: "M17 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" },
  ],
  // A stream of letters where the ends match.
  nback: [
    { d: "M3 5h5v5H3z", fill: true },
    { d: "M9.5 5h5v5h-5z" },
    { d: "M16 5h5v5h-5z", fill: true },
    { d: "M19 14v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-3" },
    { d: "M5 16l-2-2 2-2" },
  ],
};

export function moduleArt(id: string): SVGSVGElement {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "module-art");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const p of ART[id] ?? []) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", p.d);
    path.setAttribute("class", p.fill ? "art-fill" : "art-line");
    svg.append(path);
  }
  return svg;
}
