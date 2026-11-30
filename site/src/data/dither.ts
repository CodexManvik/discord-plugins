// A 4×4 Bayer matrix as CSS masks: level n keeps n of every 16 cells. Cells are 4px, so pixels stay crisp.
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function ditherUrl(level: number) {
  const rects = bayer.map((v, i) => (v < level ? `<rect x='${i % 4}' y='${Math.floor(i / 4)}' width='1' height='1'/>` : '')).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 4 4' shape-rendering='crispEdges'>${rects}</svg>`)}")`;
}

function mask(level: number) {
  const url = ditherUrl(level);
  return `-webkit-mask-image:${url};mask-image:${url};-webkit-mask-size:16px 16px;mask-size:16px 16px`;
}

/** The sky bands use these as masks. */
export const ditherVars = () => `:root{${[2, 4, 8].map((l) => `--dither-${l}:${ditherUrl(l)}`).join(';')}}`;

/** @keyframes that dissolve an element in, one Bayer step at a time. The last frame is a full mask, so nothing pops. */
export const ditherKeyframes = () => {
  const levels = [1, 3, 5, 7, 9, 11, 13, 15];
  const steps = levels.map((l, i) => `${Math.round((i / levels.length) * 100)}%{${mask(l)}}`);
  steps.push(`100%{${mask(16)}}`);
  return `@keyframes dither-in{${steps.join('')}}`;
};
