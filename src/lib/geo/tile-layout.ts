/**
 * Seat tile map layout.
 *
 * Every seat becomes one square on a grid, placed as close as it can get to
 * its district headquarters, so the tiles together take roughly the shape of
 * the state. Nothing here is stored: the same input always gives the same
 * layout, so the map never shuffles between visits.
 *
 * District positions are approximate headquarters coordinates (public
 * gazetteer knowledge, rounded to two decimals). They only steer the layout;
 * no seat boundary or voter location is implied.
 */

type LatLng = readonly [lat: number, lng: number];

export const DISTRICT_HQ: Record<string, LatLng> = {
  // Uttar Pradesh
  Saharanpur: [29.96, 77.55],
  Shamli: [29.45, 77.31],
  Muzaffarnagar: [29.47, 77.7],
  Bijnor: [29.37, 78.13],
  Moradabad: [28.84, 78.77],
  Sambhal: [28.58, 78.57],
  Rampur: [28.8, 79.03],
  Amroha: [28.9, 78.47],
  Meerut: [28.98, 77.71],
  Bagpat: [28.94, 77.22],
  Ghaziabad: [28.67, 77.45],
  Hapur: [28.73, 77.78],
  "Gautam Budh Nagar": [28.47, 77.51],
  Bulandshahr: [28.41, 77.85],
  Aligarh: [27.88, 78.08],
  Hathras: [27.6, 78.05],
  Mathura: [27.49, 77.67],
  Agra: [27.18, 78.01],
  Firozabad: [27.15, 78.4],
  Kasganj: [27.81, 78.65],
  Etah: [27.56, 78.66],
  Mainpuri: [27.23, 79.02],
  Budaun: [28.03, 79.12],
  Bareilly: [28.37, 79.43],
  Pilibhit: [28.63, 79.8],
  Shahjahanpur: [27.88, 79.91],
  "Lakhimpur Kheri": [27.95, 80.78],
  Sitapur: [27.57, 80.68],
  Hardoi: [27.4, 80.13],
  Unnao: [26.55, 80.49],
  Lucknow: [26.85, 80.95],
  Raebareli: [26.23, 81.23],
  Amethi: [26.15, 81.81],
  Sultanpur: [26.26, 82.07],
  Farrukhabad: [27.39, 79.58],
  Kannauj: [27.06, 79.92],
  Etawah: [26.78, 79.02],
  Auraiya: [26.47, 79.51],
  "Kanpur Dehat": [26.41, 79.96],
  "Kanpur Nagar": [26.45, 80.33],
  Jalaun: [25.99, 79.45],
  Jhansi: [25.45, 78.57],
  Lalitpur: [24.69, 78.41],
  Hamirpur: [25.95, 80.15],
  Mahoba: [25.29, 79.87],
  Banda: [25.48, 80.33],
  Chitrakoot: [25.2, 80.9],
  Fatehpur: [25.93, 80.81],
  Pratapgarh: [25.9, 81.94],
  Kaushambi: [25.53, 81.38],
  Prayagraj: [25.44, 81.85],
  Barabanki: [26.93, 81.19],
  Ayodhya: [26.79, 82.2],
  "Ambedkar Nagar": [26.43, 82.54],
  Bahraich: [27.57, 81.6],
  Shrawasti: [27.51, 82.0],
  Balrampur: [27.43, 82.18],
  Gonda: [27.13, 81.96],
  Siddharthnagar: [27.29, 83.07],
  Basti: [26.8, 82.73],
  "Sant Kabir Nagar": [26.77, 83.03],
  Maharajganj: [27.13, 83.56],
  Gorakhpur: [26.76, 83.37],
  Kushinagar: [26.74, 83.89],
  Deoria: [26.5, 83.78],
  Azamgarh: [26.07, 83.18],
  Mau: [25.94, 83.56],
  Ballia: [25.76, 84.15],
  Jaunpur: [25.75, 82.69],
  Ghazipur: [25.58, 83.58],
  Chandauli: [25.27, 83.27],
  Varanasi: [25.32, 82.97],
  Bhadohi: [25.39, 82.57],
  Mirzapur: [25.15, 82.57],
  Sonbhadra: [24.69, 83.07],
  // Uttarakhand
  Uttarkashi: [30.73, 78.44],
  Chamoli: [30.4, 79.32],
  Rudraprayag: [30.28, 78.98],
  "Tehri Garhwal": [30.38, 78.43],
  Dehradun: [30.32, 78.03],
  Haridwar: [29.95, 78.16],
  "Pauri Garhwal": [30.15, 78.78],
  Pithoragarh: [29.58, 80.22],
  Bageshwar: [29.84, 79.77],
  Almora: [29.6, 79.66],
  Champawat: [29.34, 80.09],
  Nainital: [29.38, 79.46],
  "Udham Singh Nagar": [28.98, 79.4],
};

/** Share of the padded box the tiles fill. Higher packs tiles tighter, so districts touch and no islands form. */
const DENSITY = 0.8;

export type TileInput = { number: number; district: string };
export type PlacedTile = { number: number; col: number; row: number };
export type TileLayout = { tiles: Map<number, PlacedTile>; cols: number; rows: number };

/**
 * Places seats round by round: in each round every district takes its next
 * seat and puts it on the free cell nearest its headquarters. Districts grow
 * evenly, so a big district cannot swallow its neighbours' space.
 */
export function layoutTiles(seats: TileInput[]): TileLayout {
  const byDistrict = new Map<string, number[]>();
  for (const s of [...seats].sort((a, b) => a.number - b.number)) {
    byDistrict.set(s.district, [...(byDistrict.get(s.district) ?? []), s.number]);
  }
  const known = [...byDistrict.keys()].filter((d) => DISTRICT_HQ[d]);
  if (!known.length) return gridFallback(seats);

  const pts = known.map((d) => DISTRICT_HQ[d]!);
  const meanLat = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const k = Math.cos((meanLat * Math.PI) / 180);
  const lats = pts.map((p) => p[0]);
  const lngs = pts.map((p) => p[1] * k);
  // Cell size: the hull of the headquarters, padded, shared out between the seats.
  const span = (Math.max(...lats) - Math.min(...lats) + 0.6) * (Math.max(...lngs) - Math.min(...lngs) + 0.6);
  const cell = Math.sqrt((span * DENSITY) / seats.length);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const target = new Map(known.map((d) => [d, [(DISTRICT_HQ[d]![1] * k - minLng) / cell, (maxLat - DISTRICT_HQ[d]![0]) / cell] as const]));

  const taken = new Set<string>();
  const placed: PlacedTile[] = [];
  const queues = new Map(known.map((d) => [d, [...byDistrict.get(d)!]]));
  const order = [...known].sort();
  let left = true;
  while (left) {
    left = false;
    for (const d of order) {
      const n = queues.get(d)!.shift();
      if (n === undefined) continue;
      left = true;
      const [tx, ty] = target.get(d)!;
      const at = nearestFree(tx, ty, taken);
      taken.add(`${at[0]},${at[1]}`);
      placed.push({ number: n, col: at[0], row: at[1] });
    }
  }
  // Seats in a district we have no position for go in a row underneath.
  const unknown = seats.filter((s) => !DISTRICT_HQ[s.district]).sort((a, b) => a.number - b.number);
  const bottom = placed.length ? Math.max(...placed.map((p) => p.row)) + 2 : 0;
  unknown.forEach((s, i) => placed.push({ number: s.number, col: i % 20, row: bottom + Math.floor(i / 20) }));

  const minCol = Math.min(...placed.map((p) => p.col));
  const minRow = Math.min(...placed.map((p) => p.row));
  const tiles = new Map(placed.map((p) => [p.number, { number: p.number, col: p.col - minCol, row: p.row - minRow }]));
  const all = [...tiles.values()];
  return { tiles, cols: Math.max(...all.map((t) => t.col)) + 1, rows: Math.max(...all.map((t) => t.row)) + 1 };
}

/** The free cell closest to (tx, ty). Ties go to the upper, then left, cell so the result never varies. */
function nearestFree(tx: number, ty: number, taken: Set<string>): [number, number] {
  const cx = Math.round(tx);
  const cy = Math.round(ty);
  let r = 0;
  while (r < 80 && !ringHasFree(cx, cy, r, taken)) r++;
  // A free cell exists at ring r; a closer one (by straight distance) can sit at most two rings further out.
  let best: [number, number] = [cx, cy];
  let bestD = Infinity;
  for (let y = cy - r - 2; y <= cy + r + 2; y++) {
    for (let x = cx - r - 2; x <= cx + r + 2; x++) {
      if (taken.has(`${x},${y}`)) continue;
      const d = (x - tx) ** 2 + (y - ty) ** 2;
      if (d < bestD - 1e-9) {
        best = [x, y];
        bestD = d;
      }
    }
  }
  return best;
}

function ringHasFree(cx: number, cy: number, r: number, taken: Set<string>) {
  for (let x = cx - r; x <= cx + r; x++) {
    for (let y = cy - r; y <= cy + r; y++) {
      if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === r && !taken.has(`${x},${y}`)) return true;
    }
  }
  return false;
}

function gridFallback(seats: TileInput[]): TileLayout {
  const cols = Math.ceil(Math.sqrt(seats.length * 1.4));
  const sorted = [...seats].sort((a, b) => a.number - b.number);
  const tiles = new Map(sorted.map((s, i) => [s.number, { number: s.number, col: i % cols, row: Math.floor(i / cols) }]));
  return { tiles, cols, rows: Math.ceil(sorted.length / cols) };
}

/**
 * The outline of all tiles together, as an SVG path in cell units, smoothed so
 * it reads as a state's edge rather than a staircase. `pad` grows each cell
 * slightly so neighbouring tiles join into one shape.
 */
export function outlinePath(layout: TileLayout): string {
  const occ = new Set([...layout.tiles.values()].map((t) => `${t.col},${t.row}`));
  const has = (c: number, r: number) => occ.has(`${c},${r}`);
  // Directed boundary edges, clockwise around each filled cell.
  const edges = new Map<string, string>();
  for (const key of occ) {
    const [c, r] = key.split(",").map(Number) as [number, number];
    if (!has(c, r - 1)) edges.set(`${c},${r}`, `${c + 1},${r}`);
    if (!has(c + 1, r)) edges.set(`${c + 1},${r}`, `${c + 1},${r + 1}`);
    if (!has(c, r + 1)) edges.set(`${c + 1},${r + 1}`, `${c},${r + 1}`);
    if (!has(c - 1, r)) edges.set(`${c},${r + 1}`, `${c},${r}`);
  }
  // Where two loops touch at a corner a start point has two exits; the map keeps one, which is enough for a faint outline.
  const loops: [number, number][][] = [];
  const seen = new Set<string>();
  for (const start of edges.keys()) {
    if (seen.has(start)) continue;
    const loop: [number, number][] = [];
    let at = start;
    while (!seen.has(at) && edges.has(at)) {
      seen.add(at);
      loop.push(at.split(",").map(Number) as [number, number]);
      at = edges.get(at)!;
    }
    // Outer edges run clockwise on screen (positive area); holes run the other way and are left out.
    if (loop.length > 3 && area(loop) > 0) loops.push(loop);
  }
  return loops
    .map((l) => chaikin(chaikin(l)))
    .map((l) => `M${l.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`)
    .join("");
}

function area(l: [number, number][]) {
  let a = 0;
  for (let i = 0; i < l.length; i++) {
    const p = l[i]!;
    const q = l[(i + 1) % l.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function chaikin(pts: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  }
  return out;
}
