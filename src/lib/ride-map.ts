const TILE_SIZE = 256;
const MAP_WIDTH = 560;
const MAP_HEIGHT = 380;
const MAP_PADDING = 54;

export function buildRideMap(coords: [latitude: number, longitude: number][]) {
  if (coords.length < 2) return undefined;

  const firstLongitude = coords[0][1];
  const points = coords.map(([latitude, longitude]) => {
    // Keep routes that cross the antimeridian on a continuous map.
    const delta = ((longitude - firstLongitude + 540) % 360) - 180;
    const x = (firstLongitude + delta + 180) / 360;
    const radians = Math.max(-85.05112878, Math.min(85.05112878, latitude)) * Math.PI / 180;
    const y = (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2;
    return [x, y] as const;
  });

  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const west = Math.min(...xs);
  const east = Math.max(...xs);
  const north = Math.min(...ys);
  const south = Math.max(...ys);
  const fit = Math.min(
    (MAP_WIDTH - 2 * MAP_PADDING) / (east - west),
    (MAP_HEIGHT - 2 * MAP_PADDING) / (south - north),
  );
  const zoom = Math.max(0, Math.min(16, Math.floor(Math.log2(fit / TILE_SIZE))));
  const tileCount = 2 ** zoom;
  const world = TILE_SIZE * tileCount;
  const left = (west + east) / 2 * world - MAP_WIDTH / 2;
  const top = (north + south) / 2 * world - MAP_HEIGHT / 2;

  const tiles = [];
  const lastColumn = Math.ceil((left + MAP_WIDTH) / TILE_SIZE) - 1;
  const lastRow = Math.min(tileCount - 1, Math.ceil((top + MAP_HEIGHT) / TILE_SIZE) - 1);
  for (let column = Math.floor(left / TILE_SIZE); column <= lastColumn; column++) {
    const tileX = ((column % tileCount) + tileCount) % tileCount;
    for (let row = Math.max(0, Math.floor(top / TILE_SIZE)); row <= lastRow; row++) {
      tiles.push({
        href: `https://tile.openstreetmap.org/${zoom}/${tileX}/${row}.png`,
        x: column * TILE_SIZE - left,
        y: row * TILE_SIZE - top,
      });
    }
  }

  const projected = points.map(([x, y]) => [x * world - left, y * world - top] as const);
  return {
    tiles,
    tileSize: TILE_SIZE,
    viewBox: `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`,
    pathD: projected.map(([x, y], i) =>
      `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`,
    ).join(" "),
    start: projected[0],
  };
}
