// Reprint the social card with `node scripts/share.mjs` after changing the wordmark or eye.
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const drawing = async (name) => {
  const svg = await readFile(new URL(`../public/${name}.svg`, import.meta.url), "utf8");
  return svg.slice(svg.indexOf("</title>") + 8, svg.lastIndexOf("</svg>"));
};
const [robo, house, eye] = await Promise.all(["art/robo", "art/house", "favicon"].map(drawing));
const ink = "#14121b";
const paper = "#fff2c9";

// Keep the sticker centered for messengers that crop the wide print to a square.
const card = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="2400" height="1260" viewBox="0 0 1200 630" color="${ink}" fill="${ink}">
  <defs>
    <pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <circle cx="4" cy="4" r="1.8"/>
    </pattern>
    <g id="sticker">${eye.replace(/ stroke="[^"]+" stroke-width="[^"]+"/g, "")}</g>
  </defs>
  <rect width="1200" height="630" fill="#ffcf14"/>
  <path fill="url(#dots)" d="M0 0H550L0 510ZM1200 630H650L1200 120Z"/>
  <g transform="rotate(-3 600 315)">
    <g transform="translate(-30 -36) scale(.765 .718)">${robo}</g>
    <g transform="translate(-30 308) scale(.763 .747)">${house}</g>
  </g>
  <g transform="translate(592 316) rotate(-32) scale(5.1) translate(-32 -32)" stroke-linejoin="round">
    <use xlink:href="#sticker" stroke="${ink}" stroke-width="6.8" transform="translate(-1 2)"/>
    <use xlink:href="#sticker" stroke="${paper}" stroke-width="6.4"/>
    ${eye}
  </g>
</svg>`;
await sharp(Buffer.from(card)).resize(1200, 630).png({ palette: true, colours: 256 })
  .toFile(new URL("../src/assets/robo-house.png", import.meta.url).pathname);
