/** Tiny dependency-free SVG charts. */

const NS = "http://www.w3.org/2000/svg";

export interface SparkOptions {
  width?: number;
  height?: number;
  min?: number;
  max?: number;
}

/**
 * Accuracy trend line. Renders an accessible SVG with a labelled summary and
 * inherits its color from CSS (`currentColor`).
 */
export function sparkline(
  values: readonly number[],
  opts: SparkOptions = {},
): SVGSVGElement {
  const width = opts.width ?? 120;
  const height = opts.height ?? 30;
  const pad = 3;
  const min = opts.min ?? 0;
  const max = opts.max ?? 100;
  const span = max - min || 1;

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("class", "spark");
  svg.setAttribute("role", "img");
  svg.setAttribute(
    "aria-label",
    `Accuracy trend, oldest to newest: ${values.join(", ")}`,
  );

  const points = values.map((v, i) => {
    const x = pad + (i * (width - pad * 2)) / Math.max(1, values.length - 1);
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return [x, y] as const;
  });

  if (points.length > 1) {
    const line = document.createElementNS(NS, "polyline");
    line.setAttribute("points", points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "));
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", "currentColor");
    line.setAttribute("stroke-width", "1.6");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("stroke-linejoin", "round");
    svg.append(line);
  }

  const last = points[points.length - 1];
  if (last) {
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", last[0].toFixed(1));
    dot.setAttribute("cy", last[1].toFixed(1));
    dot.setAttribute("r", "2.2");
    dot.setAttribute("fill", "currentColor");
    svg.append(dot);
  }
  return svg;
}
