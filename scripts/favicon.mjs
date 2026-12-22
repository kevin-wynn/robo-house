// Run with `node scripts/favicon.mjs` after editing the flying eye.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("../public/", import.meta.url);
const svg = await readFile(new URL("favicon.svg", root), "utf8");
const render = (size, gaze = "44 33") => {
  const eye = svg.replace('id="iris" transform="translate(44 33)"', `id="iris" transform="translate(${gaze})"`);
  return sharp(Buffer.from(eye), { density: 432 }).resize(size).png();
};

await render(64, "31 32").toFile(new URL("art/eye-left.png", root).pathname);
await render(64, "32 43").toFile(new URL("art/eye-down.png", root).pathname);
await render(150).extend({ top: 15, bottom: 15, left: 15, right: 15, background: "#ffe23c" })
  .flatten({ background: "#ffe23c" }).toFile(new URL("apple-touch-icon.png", root).pathname);

// ICO directory, followed by one PNG per physical tab size.
const sizes = [16, 32, 48];
const directory = Buffer.alloc(6 + 16 * sizes.length);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
let offset = directory.length;
const frames = await Promise.all(sizes.map(size => render(size).toBuffer()));
frames.forEach((frame, i) => {
  const entry = 6 + 16 * i;
  directory[entry] = directory[entry + 1] = sizes[i];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(frame.length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
});
await writeFile(new URL("favicon.ico", root), Buffer.concat([directory, ...frames]));
