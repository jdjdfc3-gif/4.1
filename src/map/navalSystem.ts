import type { Language } from '../data/content';
import {
  getCountryWhiteDotCityIds,
  getNavalCounterMultiplier,
  LANDLOCKED_CODES,
  SHIP_PROJECTS,
  type ActiveWar,
  type NavalClass,
} from '../data/strategyData';
import type { DivisionUnit } from './divisionMovement';
import {
  findProvinceAtWorldXY,
  MAP_HEIGHT,
  MAP_WIDTH,
  type GeneratedVoronoiWorld,
  type VoronoiProvince,
} from './provinceGenerator';

export interface ShipUnit {
  id: string;
  specId: string;
  name: { en: string; uk: string };
  navalClass: NavalClass;
  hp: number;
  maxHp: number;
  attack: number;
  canShoreBombard: boolean;
  divisionCapacity: number;
}

export interface WaterPoint {
  x: number;
  y: number;
}

export interface NavalSquadron {
  id: string;
  countryId: string;
  countryColor: string;
  countryCode: string;
  cellKey: string;
  wx: number;
  wy: number;
  targetCellKey: string | null;
  path: string[]; // Legacy/debug cell queue (kept empty for free-space mode)
  waypoints: WaterPoint[]; // Free open-water (x, y) waypoints strictly over blue sea!
  stepProgress: number; // Unused in continuous speed-based sailing
  ships: ShipUnit[];
  facing: 1 | -1;
  embarkedDivisionIds?: string[]; // Land divisions currently carried aboard Transports & Battleships
  dockAtProvinceId?: number | null; // Friendly port city province ID to dock into upon arrival
}

export interface WaterCell {
  key: string;
  gx: number;
  gy: number;
  wx: number;
  wy: number;
}

export interface WaterGrid {
  cellSize: number;
  cols: number;
  rows: number;
  cells: Map<string, WaterCell>;
  coastalCellsByCountry: Map<string, WaterCell[]>;
}

export const WATER_CELL_SIZE = 18; // Fine open-sea routing mesh (never blocks coastal ships!)
export const BATTLESHIP_BOMBARD_RANGE = 3; // 2–3 land hexes inland from adjacent coast
export const NAVAL_DOCK_DISTANCE = 95; // Distance to a friendly port city where squadrons can dock or embark
export const MIN_SHIPS_FOR_NAVAL_BATTLE = 2; // Battles trigger when >=2 enemy ships enter combat radius

export function makeWaterCellKey(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

export function getWaterCellCoords(wx: number, wy: number, cellSize = WATER_CELL_SIZE): [number, number] {
  const gx = Math.floor(wx / cellSize);
  const gy = Math.floor(wy / cellSize);
  return [gx, gy];
}

export function getWaterCellCenter(gx: number, gy: number, cellSize = WATER_CELL_SIZE): [number, number] {
  // Subtle staggered hex-grid offset for natural sea lane movement
  const xOffset = gy % 2 === 1 ? cellSize * 0.5 : 0;
  return [gx * cellSize + cellSize * 0.5 + xOffset, gy * cellSize + cellSize * 0.5];
}

export function isWorldXYWater(world: GeneratedVoronoiWorld, wx: number, wy: number): boolean {
  if (wx < 0 || wy < 0 || wx > MAP_WIDTH || wy > MAP_HEIGHT) return false;
  return findProvinceAtWorldXY(world, wx, wy) === null;
}

/**
 * Builds a staggered hex-like blue-water cell grid over the ocean.
 * ONLY cells whose center falls on open blue water (no land province hit) are traversable by ships.
 */
export function buildWaterGrid(
  world: GeneratedVoronoiWorld,
  cellSize = WATER_CELL_SIZE
): WaterGrid {
  const cols = Math.ceil(MAP_WIDTH / cellSize);
  const rows = Math.ceil(MAP_HEIGHT / cellSize);
  const cells = new Map<string, WaterCell>();
  const coastalCellsByCountry = new Map<string, WaterCell[]>();
  const seenCoastal = new Map<string, Set<string>>();

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const [wx, wy] = getWaterCellCenter(gx, gy, cellSize);
      if (wx < 0 || wx > MAP_WIDTH || wy < 0 || wy > MAP_HEIGHT) continue;
      if (findProvinceAtWorldXY(world, wx, wy) !== null) continue;
      const key = makeWaterCellKey(gx, gy);
      cells.set(key, { key, gx, gy, wx, wy });
    }
  }

  // Register coastal launch cells for each coastal country by checking direct neighbors around each cell
  const dirs = [
    [-cellSize, 0],
    [cellSize, 0],
    [0, -cellSize],
    [0, cellSize],
    [-cellSize * 0.85, -cellSize * 0.85],
    [cellSize * 0.85, -cellSize * 0.85],
    [-cellSize * 0.85, cellSize * 0.85],
    [cellSize * 0.85, cellSize * 0.85],
  ];

  for (const cell of cells.values()) {
    for (let d = 0; d < dirs.length; d++) {
      const hit = findProvinceAtWorldXY(world, cell.wx + dirs[d][0], cell.wy + dirs[d][1]);
      if (!hit) continue;
      const cid = hit.country.id;
      let set = seenCoastal.get(cid);
      if (!set) {
        set = new Set<string>();
        seenCoastal.set(cid, set);
        coastalCellsByCountry.set(cid, []);
      }
      if (!set.has(cell.key)) {
        set.add(cell.key);
        coastalCellsByCountry.get(cid)!.push(cell);
      }
    }
  }

  return { cellSize, cols, rows, cells, coastalCellsByCountry };
}

/**
 * Returns the 6 hex-grid neighbors of a water cell that are STRICTLY water cells (never land).
 */
export function getWaterCellNeighbors(grid: WaterGrid, cell: WaterCell): WaterCell[] {
  const isOdd = cell.gy % 2 === 1;
  const offsets: Array<[number, number]> = isOdd
    ? [
        [1, 0],
        [-1, 0],
        [0, -1],
        [1, -1],
        [0, 1],
        [1, 1],
      ]
    : [
        [1, 0],
        [-1, 0],
        [-1, -1],
        [0, -1],
        [-1, 1],
        [0, 1],
      ];

  const out: WaterCell[] = [];
  for (let i = 0; i < offsets.length; i++) {
    const nx = cell.gx + offsets[i][0];
    const ny = cell.gy + offsets[i][1];
    const nCell = grid.cells.get(makeWaterCellKey(nx, ny));
    if (nCell) out.push(nCell);
  }
  return out;
}

/**
 * Finds the nearest valid blue-water cell to any clicked world coordinate.
 */
export function findNearestWaterCell(
  grid: WaterGrid,
  wx: number,
  wy: number,
  maxDist = WATER_CELL_SIZE * 2.2
): WaterCell | null {
  const [cgx, cgy] = getWaterCellCoords(wx, wy, grid.cellSize);
  const searchRadius = Math.max(2, Math.ceil(maxDist / grid.cellSize));
  let best: WaterCell | null = null;
  let bestD2 = maxDist * maxDist;

  for (let dy = -searchRadius; dy <= searchRadius; dy++) {
    for (let dx = -searchRadius; dx <= searchRadius; dx++) {
      const cell = grid.cells.get(makeWaterCellKey(cgx + dx, cgy + dy));
      if (!cell) continue;
      const d2 = (cell.wx - wx) ** 2 + (cell.wy - wy) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = cell;
      }
    }
  }
  return best;
}

/**
 * Water-only BFS pathfinding: guarantees every step in the returned path is a blue-water cell!
 */
export function findWaterPath(
  grid: WaterGrid,
  startKey: string,
  goalKey: string,
  maxExplored = 3500
): string[] | null {
  if (startKey === goalKey) return [];
  const start = grid.cells.get(startKey);
  const goal = grid.cells.get(goalKey);
  if (!start || !goal) return null;

  const queue: string[] = [startKey];
  const visited = new Set<string>([startKey]);
  const parent = new Map<string, string>();
  let explored = 0;

  while (queue.length > 0 && explored < maxExplored) {
    const currKey = queue.shift()!;
    explored += 1;
    const curr = grid.cells.get(currKey);
    if (!curr) continue;

    const neighbors = getWaterCellNeighbors(grid, curr);
    // Slight heuristic ordering toward goal improves responsiveness on huge oceans
    neighbors.sort(
      (a, b) =>
        (a.wx - goal.wx) ** 2 +
        (a.wy - goal.wy) ** 2 -
        ((b.wx - goal.wx) ** 2 + (b.wy - goal.wy) ** 2)
    );

    for (let i = 0; i < neighbors.length; i++) {
      const next = neighbors[i];
      if (visited.has(next.key)) continue;
      visited.add(next.key);
      parent.set(next.key, currKey);
      if (next.key === goalKey) {
        const path: string[] = [];
        let node: string | undefined = goalKey;
        while (node !== undefined && node !== startKey) {
          path.push(node);
          node = parent.get(node);
        }
        path.reverse();
        return path;
      }
      queue.push(next.key);
    }
  }

  return null;
}

/**
 * Ray-samples the straight segment (x0,y0)->(x1,y1) strictly on open blue water.
 * Returns true ONLY if no land province lies along the line!
 */
export function isWaterSegmentClear(
  world: GeneratedVoronoiWorld,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sampleStep = 3
): boolean {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.ceil(dist / sampleStep));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    if (!isWorldXYWater(world, x, y)) return false;
  }
  return true;
}

/**
 * Prunes unnecessary zig-zag grid steps into smooth open-water navigation segments
 * while guaranteeing every kept segment stays 100% over blue water.
 */
export function smoothWaterRoute(
  world: GeneratedVoronoiWorld,
  startX: number,
  startY: number,
  rawPoints: WaterPoint[]
): WaterPoint[] {
  if (rawPoints.length <= 1) return rawPoints;
  const out: WaterPoint[] = [];
  let anchorX = startX;
  let anchorY = startY;
  let idx = 0;

  while (idx < rawPoints.length) {
    let farthest = idx;
    for (let j = rawPoints.length - 1; j > idx; j--) {
      if (isWaterSegmentClear(world, anchorX, anchorY, rawPoints[j].x, rawPoints[j].y, 3)) {
        farthest = j;
        break;
      }
    }
    const chosen = rawPoints[farthest];
    out.push(chosen);
    anchorX = chosen.x;
    anchorY = chosen.y;
    idx = farthest + 1;
  }
  return out;
}

/**
 * FREE OPEN-WATER (x, y) navigation:
 * 1) Direct line if the straight path to (targetX, targetY) stays completely on blue water.
 * 2) Otherwise smoothly curves around islands/peninsulas using the fine water mesh + line-of-sight pruning.
 * Never locks ships to coarse hex centers!
 */
export function findFreeWaterRoute(
  world: GeneratedVoronoiWorld,
  grid: WaterGrid,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number
): WaterPoint[] | null {
  if (!isWorldXYWater(world, targetX, targetY)) return null;

  // Fast path: unobstructed open-sea straight course!
  if (isWaterSegmentClear(world, startX, startY, targetX, targetY, 3)) {
    return [{ x: targetX, y: targetY }];
  }

  // Fallback detour around islands/peninsulas via fine water mesh
  const startCell = findNearestWaterCell(grid, startX, startY, grid.cellSize * 4);
  const goalCell = findNearestWaterCell(grid, targetX, targetY, grid.cellSize * 4);
  if (!startCell || !goalCell) return null;

  const cellKeys = findWaterPath(grid, startCell.key, goalCell.key, 6500);
  if (!cellKeys) return null;

  const rawPoints: WaterPoint[] = [];
  for (let i = 0; i < cellKeys.length; i++) {
    const c = grid.cells.get(cellKeys[i]);
    if (c) rawPoints.push({ x: c.wx, y: c.wy });
  }
  rawPoints.push({ x: targetX, y: targetY });

  return smoothWaterRoute(world, startX, startY, rawPoints);
}

export function createShipUnit(specId: string, suffix?: string): ShipUnit | null {
  const spec = SHIP_PROJECTS.find((p) => p.id === specId);
  if (!spec) return null;
  const maxHp =
    spec.navalClass === 'battleship'
      ? 220
      : spec.navalClass === 'destroyer'
        ? 120
        : spec.navalClass === 'submarine'
          ? 90
          : 70;
  return {
    id: `ship_${specId}_${suffix ?? `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`}`,
    specId: spec.id,
    name: { ...spec.name },
    navalClass: spec.navalClass,
    hp: maxHp,
    maxHp,
    attack: spec.power,
    canShoreBombard: spec.canShoreBombard,
    divisionCapacity: spec.divisionCapacity,
  };
}

export function squadronHasBattleship(squadron: NavalSquadron): boolean {
  return squadron.ships.some((s) => s.canShoreBombard && s.hp > 0);
}

/**
 * Computes ALL enemy land provinces within 2–3 hexes inland from the coast adjacent to
 * a Battleship squadron on water. Only Battleship squadrons return non-empty sets!
 */
export function getBattleshipBombardRangeProvinces(
  squadron: NavalSquadron,
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  warEnemyIds: Set<string>,
  rangeHexes = BATTLESHIP_BOMBARD_RANGE
): Set<number> {
  const targets = new Set<number>();
  if (!squadronHasBattleship(squadron) || warEnemyIds.size === 0) return targets;

  // Step 1: Collect coastal land provinces directly touching the Battleship's water position (distance 0)
  // Equivalent to 2–3 land hexes inland from ANY free-water (x, y) coordinate!
  const coastalSeeds = new Map<number, number>();
  const coastSearchRadius = 64;
  const coastR2 = coastSearchRadius * coastSearchRadius;

  for (let i = 0; i < world.provinces.length; i++) {
    const p = world.provinces[i];
    if (!p) continue;
    const d2 = (p.seedX - squadron.wx) ** 2 + (p.seedY - squadron.wy) ** 2;
    if (d2 <= coastR2) {
      coastalSeeds.set(p.id, 0);
    }
  }

  // Fallback: expand search slightly if coastal province seeds are large (e.g. Arctic/Pacific)
  if (coastalSeeds.size === 0) {
    let bestProv: VoronoiProvince | null = null;
    let bestD2 = (WATER_CELL_SIZE * 5.0) ** 2;
    for (let i = 0; i < world.provinces.length; i++) {
      const p = world.provinces[i];
      if (!p) continue;
      const d2 = (p.seedX - squadron.wx) ** 2 + (p.seedY - squadron.wy) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestProv = p;
      }
    }
    if (bestProv) coastalSeeds.set(bestProv.id, 0);
  }

  // Step 2: BFS up to `rangeHexes` (3 hexes inland from the coast!)
  const queue: number[] = [...coastalSeeds.keys()];
  while (queue.length > 0) {
    const pid = queue.shift()!;
    const dist = coastalSeeds.get(pid) ?? 0;
    const prov = world.provinces[pid];
    if (prov && warEnemyIds.has(prov.countryId)) {
      targets.add(pid);
    }
    if (dist >= rangeHexes) continue;
    const adj = worldAdj.get(pid) ?? [];
    for (let k = 0; k < adj.length; k++) {
      const nid = adj[k];
      if (coastalSeeds.has(nid)) continue;
      coastalSeeds.set(nid, dist + 1);
      queue.push(nid);
    }
  }

  return targets;
}

/**
 * STRICT Capital Protection Rule against Battleship shore bombardment:
 * A Capital CANNOT be bombarded from the sea as long as its country controls ANY other
 * province or the capital is surrounded by its own provinces.
 * Only when isolated / last remaining hex may a Battleship bombard it.
 */
export function checkCapitalBombardAllowed(
  targetProv: VoronoiProvince,
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>
): { allowed: boolean; reasonUk?: string; reasonEn?: string } {
  const owner = world.countryById.get(targetProv.countryId);
  const isCapital = targetProv.isCapital || owner?.capitalProvinceId === targetProv.id;
  if (!isCapital) return { allowed: true };

  // Check adjacent hexes owned by the same country
  const neighbors = worldAdj.get(targetProv.id) ?? [];
  let ownNeighborCount = 0;
  for (let i = 0; i < neighbors.length; i++) {
    const np = world.provinces[neighbors[i]];
    if (np && np.countryId === targetProv.countryId) {
      ownNeighborCount += 1;
    }
  }

  // Check total other hexes currently controlled by the target country across the world map
  let otherOwnedCount = 0;
  for (let i = 0; i < world.provinces.length; i++) {
    const p = world.provinces[i];
    if (p && p.id !== targetProv.id && p.countryId === targetProv.countryId) {
      otherOwnedCount += 1;
      break;
    }
  }

  if (ownNeighborCount > 0 || otherOwnedCount > 0) {
    return {
      allowed: false,
      reasonUk:
        'Столицю неможливо обстріляти з моря, поки країна контролює інші території',
      reasonEn:
        'The capital cannot be bombarded from the sea while the nation controls other territories',
    };
  }

  return { allowed: true };
}

/**
 * Spawns visible starting naval squadrons for coastal powers directly onto blue-water hexes
 * so all nations' ships are immediately visible on the world map.
 */
export function spawnInitialWorldFleets(
  world: GeneratedVoronoiWorld,
  waterGrid: WaterGrid
): NavalSquadron[] {
  const squadrons: NavalSquadron[] = [];
  const MAJOR_NAVAL = new Set(['US', 'CN', 'RU', 'GB', 'FR', 'JP', 'DE', 'IT', 'TR', 'IN', 'KR', 'ES', 'BR', 'AU']);
  const REGIONAL_NAVAL = new Set(['UA', 'PL', 'SE', 'NO', 'GR', 'EG', 'ID', 'TW', 'NL', 'CA', 'AR', 'VN', 'SA', 'IR', 'PK']);

  for (let i = 0; i < world.countries.length; i++) {
    const c = world.countries[i];
    const code = c.meta.code;
    if (LANDLOCKED_CODES.has(code)) continue;
    const isMajor = MAJOR_NAVAL.has(code);
    const isRegional = REGIONAL_NAVAL.has(code);
    if (!isMajor && !isRegional) continue;

    const launchCells = waterGrid.coastalCellsByCountry.get(c.id);
    if (!launchCells || launchCells.length === 0) continue;

    const cell = launchCells[0];
    const shipIds: string[] = isMajor
      ? ['navy_tr_1', 'navy_dd_1', 'navy_dd_1', 'navy_sub_1', 'navy_bb_1']
      : ['navy_tr_1', 'navy_dd_1', 'navy_sub_1'];

    const ships: ShipUnit[] = [];
    for (let s = 0; s < shipIds.length; s++) {
      const unit = createShipUnit(shipIds[s], `init_${code}_${s + 1}`);
      if (unit) ships.push(unit);
    }
    if (ships.length === 0) continue;

    squadrons.push({
      id: `sq_init_${c.id}`,
      countryId: c.id,
      countryColor: c.meta.color,
      countryCode: code,
      cellKey: cell.key,
      wx: cell.wx,
      wy: cell.wy,
      targetCellKey: null,
      path: [],
      waypoints: [],
      stepProgress: 0,
      ships,
      facing: i % 2 === 0 ? 1 : -1,
      embarkedDivisionIds: [],
    });
  }

  return squadrons;
}

// ---------------------------------------------------------------------------
// Amphibious Landings (Transports + Battleships carrying 1 div each)
// ---------------------------------------------------------------------------

/** Total alive division-carrying capacity across Transports (1/2) and Battleships (1). */
export function getSquadronDivisionCapacity(squadron: NavalSquadron): number {
  let cap = 0;
  for (const s of squadron.ships) {
    if (s.hp > 0 && s.divisionCapacity > 0) {
      cap += s.divisionCapacity;
    }
  }
  return cap;
}

export function getSquadronFreeCapacity(squadron: NavalSquadron): number {
  const used = squadron.embarkedDivisionIds?.length ?? 0;
  return Math.max(0, getSquadronDivisionCapacity(squadron) - used);
}

/**
 * Returns land provinces within coastal reach of a squadron's current sea position.
 * Used both to embark friendly divisions from shore/port and to disembark onto coastal hexes.
 */
export function findCoastalLandProvincesForSquadron(
  squadron: NavalSquadron,
  world: GeneratedVoronoiWorld,
  maxDist = 82
): VoronoiProvince[] {
  const r2 = maxDist * maxDist;
  const matches: Array<{ prov: VoronoiProvince; d2: number }> = [];
  for (let i = 0; i < world.provinces.length; i++) {
    const p = world.provinces[i];
    if (!p) continue;
    const d2 = (p.seedX - squadron.wx) ** 2 + (p.seedY - squadron.wy) ** 2;
    if (d2 <= r2) {
      matches.push({ prov: p, d2 });
    }
  }
  matches.sort((a, b) => a.d2 - b.d2);
  return matches.map((m) => m.prov);
}

/** Checks if a province is a white-dot city (port city when on coast). */
export function isProvincePortCity(
  world: GeneratedVoronoiWorld,
  provinceId: number,
  portCityProvinceIds?: Set<number>
): boolean {
  if (portCityProvinceIds && portCityProvinceIds.has(provinceId)) return true;
  const prov = world.provinces[provinceId];
  if (!prov) return false;
  if (prov.isCapital) return true;
  const owner = world.countryById.get(prov.countryId);
  if (!owner) return false;
  return getCountryWhiteDotCityIds(owner).includes(provinceId);
}

/** Checks strictly whether a province has a built Port (built-in port city OR player-constructed port). */
export function hasProvinceBuiltPort(
  provinceId: number,
  portCityProvinceIds: Set<number>
): boolean {
  return portCityProvinceIds.has(provinceId);
}

/** Checks whether a land province sits on or directly beside navigable blue water. */
export function isProvinceCoastal(
  waterGrid: WaterGrid,
  prov: VoronoiProvince,
  maxDist = NAVAL_DOCK_DISTANCE
): boolean {
  const r2 = maxDist * maxDist;
  const list = waterGrid.coastalCellsByCountry.get(prov.countryId);
  if (list) {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if ((c.wx - prov.seedX) ** 2 + (c.wy - prov.seedY) ** 2 <= r2) return true;
    }
  }
  return findNearestWaterCell(waterGrid, prov.seedX, prov.seedY, maxDist) !== null;
}

/** Finds the closest open-water point adjacent to a coastal port city so a squadron can sail to dock. */
export function findBestWaterPointNearProvince(
  waterGrid: WaterGrid,
  prov: VoronoiProvince,
  maxDist = NAVAL_DOCK_DISTANCE * 1.4
): WaterCell | null {
  return findNearestWaterCell(waterGrid, prov.seedX, prov.seedY, maxDist);
}

/**
 * Returns ONLY friendly or allied coastal cities with a BUILT Port within reach of a squadron.
 * Empty coastlines and cities without a Port are NEVER eligible for boarding divisions.
 */
export function findEmbarkablePortProvincesForSquadron(
  squadron: NavalSquadron,
  world: GeneratedVoronoiWorld,
  allowedOwnerIds: Set<string>,
  portCityProvinceIds: Set<number>,
  maxDist = NAVAL_DOCK_DISTANCE
): VoronoiProvince[] {
  const nearby = findCoastalLandProvincesForSquadron(squadron, world, maxDist);
  return nearby.filter(
    (p) => allowedOwnerIds.has(p.countryId) && hasProvinceBuiltPort(p.id, portCityProvinceIds)
  );
}

export interface StrictEmbarkContext {
  world: GeneratedVoronoiWorld;
  allowedOwnerIds: Set<string>;
  portCityProvinceIds: Set<number>;
  maxDist?: number;
}

/**
 * Loads a friendly land division aboard a Transport or Battleship squadron.
 * When `strictContext` is supplied, enforces the strict rule that the squadron MUST be at
 * an own or allied coastal city with a built Port, and the division must stand ON that exact hex!
 */
export function embarkDivisionOnSquadron(
  squadron: NavalSquadron,
  division: DivisionUnit,
  strictContext?: StrictEmbarkContext
): { squadron: NavalSquadron; division: DivisionUnit } | null {
  if (squadron.countryId !== division.countryId) return null;
  if (division.inCombat || division.isRetreating || division.embarkedOnSquadronId) return null;
  if (getSquadronFreeCapacity(squadron) <= 0) return null;
  const carried = squadron.embarkedDivisionIds ?? [];
  if (carried.includes(division.id)) return null;

  if (strictContext) {
    const prov = strictContext.world.provinces[division.provinceId];
    if (!prov) return null;
    if (!strictContext.allowedOwnerIds.has(prov.countryId)) return null;
    if (!hasProvinceBuiltPort(prov.id, strictContext.portCityProvinceIds)) return null;
    const maxDist = strictContext.maxDist ?? NAVAL_DOCK_DISTANCE;
    const d2 = (prov.seedX - squadron.wx) ** 2 + (prov.seedY - squadron.wy) ** 2;
    if (d2 > maxDist * maxDist) return null;
  }

  return {
    squadron: {
      ...squadron,
      embarkedDivisionIds: [...carried, division.id],
    },
    division: {
      ...division,
      embarkedOnSquadronId: squadron.id,
      x: squadron.wx,
      y: squadron.wy,
      path: [],
      targetProvinceId: null,
      stepProgress: 0,
      inCombat: false,
      isRetreating: false,
      retreatDestProvinceId: null,
      cutOffFromPort: false,
    },
  };
}

/**
 * Disembarks one carried division from a squadron onto a coastal land province.
 * Immediately flags `cutOffFromPort = true` if landing on a non-port hex disconnected from homeland/port.
 * Battleships stay on water after disembarkation to provide 2–3 hex shore bombardment!
 */
export function disembarkDivisionFromSquadron(
  squadron: NavalSquadron,
  division: DivisionUnit,
  targetProv: VoronoiProvince,
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  divisions: DivisionUnit[],
  wars: ActiveWar[],
  portCityProvinceIds?: Set<number>
): {
  squadron: NavalSquadron;
  division: DivisionUnit;
  capturedProvince: boolean;
  startBattle: boolean;
} | null {
  const carried = squadron.embarkedDivisionIds ?? [];
  if (!carried.includes(division.id)) return null;

  const isFriendly = targetProv.countryId === squadron.countryId;
  const isWarEnemy = wars.some(
    (w) =>
      w.status === 'active' &&
      ((w.aggressorId === squadron.countryId && w.defenderId === targetProv.countryId) ||
        (w.defenderId === squadron.countryId && w.aggressorId === targetProv.countryId))
  );
  if (!isFriendly && !isWarEnemy) return null;

  const occupyingEnemy = divisions.some(
    (d) =>
      d.id !== division.id &&
      !d.embarkedOnSquadronId &&
      d.provinceId === targetProv.id &&
      wars.some(
        (w) =>
          w.status === 'active' &&
          ((w.aggressorId === squadron.countryId && w.defenderId === d.countryId) ||
            (w.defenderId === squadron.countryId && w.aggressorId === d.countryId))
      )
  );
  const occupyingFriendly = divisions.some(
    (d) =>
      d.id !== division.id &&
      !d.embarkedOnSquadronId &&
      d.provinceId === targetProv.id &&
      d.countryId === squadron.countryId
  );
  if (occupyingFriendly || occupyingEnemy) return null;

  let capturedProvince = false;
  const startBattle = false;
  if (isWarEnemy) {
    const owner = world.countryById.get(squadron.countryId);
    if (owner) {
      targetProv.countryId = owner.id;
      targetProv.owner = owner.id;
      targetProv.countryMeta = owner.meta;
      targetProv.politicalHex = owner.meta.color;
      capturedProvince = true;
    }
  }

  const nextSquadron: NavalSquadron = {
    ...squadron,
    embarkedDivisionIds: carried.filter((id) => id !== division.id),
  };

  const nextDiv: DivisionUnit = {
    ...division,
    embarkedOnSquadronId: null,
    provinceId: targetProv.id,
    x: targetProv.seedX,
    y: targetProv.seedY,
    path: [],
    targetProvinceId: null,
    stepProgress: 0,
    inCombat: startBattle,
    isRetreating: false,
    retreatDestProvinceId: null,
    cutOffFromPort: false,
  };

  // Evaluate immediate HOI4 port-city supply status upon touching shore
  const tempDivs = divisions.map((d) => (d.id === nextDiv.id ? nextDiv : d));
  const cutOffSet = computePortCutOffDivisionIds(world, worldAdj, tempDivs, portCityProvinceIds);
  nextDiv.cutOffFromPort = cutOffSet.has(nextDiv.id);

  return {
    squadron: nextSquadron,
    division: nextDiv,
    capturedProvince,
    startBattle,
  };
}

// ---------------------------------------------------------------------------
// Rock-Paper-Scissors Daily Naval Combat (DD > Sub > BB > DD + DD Screens TR)
// ---------------------------------------------------------------------------

export const NAVAL_ENGAGEMENT_RADIUS = 48;

export interface NavalBattleResult {
  squadrons: NavalSquadron[];
  divisions: DivisionUnit[];
  notices: string[];
  drownedDivisionsCount: number;
  sunkShipsCount: number;
  engagedSquadronIds: string[];
}

function areAtWarNaval(wars: ActiveWar[], a: string, b: string): boolean {
  if (a === b) return false;
  return wars.some(
    (w) =>
      w.status === 'active' &&
      ((w.aggressorId === a && w.defenderId === b) || (w.defenderId === a && w.aggressorId === b))
  );
}

/**
 * Picks target ship index inside defender squadron respecting exact RPS roles & Destroyer screening:
 * - Destroyers prioritize Submarines.
 * - Submarines hunt unescorted Transports, then Battleships (blocked from Transports while Destroyers live!).
 * - Battleships prioritize Destroyers.
 */
function pickNavalTargetIndex(attacker: ShipUnit, defenderShips: ShipUnit[]): number {
  const aliveIndices: number[] = [];
  for (let i = 0; i < defenderShips.length; i++) {
    if (defenderShips[i].hp > 0) aliveIndices.push(i);
  }
  if (aliveIndices.length === 0) return -1;

  const findClass = (cls: NavalClass) =>
    aliveIndices.find((idx) => defenderShips[idx].navalClass === cls) ?? -1;

  const hasLivingDestroyerScreen = aliveIndices.some(
    (idx) => defenderShips[idx].navalClass === 'destroyer'
  );

  if (attacker.navalClass === 'destroyer') {
    const sub = findClass('submarine');
    if (sub !== -1) return sub;
    const dd = findClass('destroyer');
    if (dd !== -1) return dd;
    const tr = findClass('transport');
    if (tr !== -1) return tr;
  } else if (attacker.navalClass === 'submarine') {
    // Submarines slaughter UNESCORTED transports; when Destroyers escort, subs must engage screen or Battleships!
    if (!hasLivingDestroyerScreen) {
      const tr = findClass('transport');
      if (tr !== -1) return tr;
    }
    const bb = findClass('battleship');
    if (bb !== -1) return bb;
    const dd = findClass('destroyer');
    if (dd !== -1) return dd;
  } else if (attacker.navalClass === 'battleship') {
    const dd = findClass('destroyer');
    if (dd !== -1) return dd;
    const bb = findClass('battleship');
    if (bb !== -1) return bb;
    const tr = findClass('transport');
    if (tr !== -1) return tr;
  }

  return aliveIndices[0];
}

/**
 * Resolves one game day of open-sea battles between colliding enemy squadrons.
 * Enforces Destroyer > Submarine > Battleship > Destroyer, Destroyer escorting of Transports,
 * and drowns embarked land divisions if their carrying ships or squadron are sunk!
 */
export function resolveDailyNavalCombat(
  squadrons: NavalSquadron[],
  divisions: DivisionUnit[],
  wars: ActiveWar[],
  language: Language
): NavalBattleResult {
  const uk = language === 'uk';
  const notices: string[] = [];
  let sunkShipsCount = 0;
  let drownedDivisionsCount = 0;

  if (squadrons.length < 2 || wars.length === 0) {
    return {
      squadrons,
      divisions,
      notices,
      drownedDivisionsCount,
      sunkShipsCount,
      engagedSquadronIds: [],
    };
  }

  const r2 = NAVAL_ENGAGEMENT_RADIUS * NAVAL_ENGAGEMENT_RADIUS;
  const cloned: NavalSquadron[] = squadrons.map((sq) => ({
    ...sq,
    ships: sq.ships.map((s) => ({ ...s })),
    embarkedDivisionIds: [...(sq.embarkedDivisionIds ?? [])],
  }));

  const countLivingShips = (sq: NavalSquadron) => sq.ships.reduce((sum, s) => sum + (s.hp > 0 ? 1 : 0), 0);

  // Count total living enemy ships inside the combat radius around a given squadron
  const countEnemyShipsInRadius = (center: NavalSquadron): number => {
    let total = 0;
    for (let k = 0; k < cloned.length; k++) {
      const other = cloned[k];
      if (other.id === center.id || !areAtWarNaval(wars, center.countryId, other.countryId)) continue;
      if ((center.wx - other.wx) ** 2 + (center.wy - other.wy) ** 2 <= r2) {
        total += countLivingShips(other);
      }
    }
    return total;
  };

  const pairedThisTick = new Set<string>();
  const engagedAny = new Set<string>();

  for (let i = 0; i < cloned.length; i++) {
    const a = cloned[i];
    if (a.ships.every((s) => s.hp <= 0) || pairedThisTick.has(a.id)) continue;

    const enemyShipsNearA = countEnemyShipsInRadius(a);

    for (let j = i + 1; j < cloned.length; j++) {
      const b = cloned[j];
      if (b.ships.every((s) => s.hp <= 0) || pairedThisTick.has(b.id)) continue;
      if (!areAtWarNaval(wars, a.countryId, b.countryId)) continue;
      const d2 = (a.wx - b.wx) ** 2 + (a.wy - b.wy) ** 2;
      if (d2 > r2) continue;

      // Multi-ship trigger: battle starts automatically when >=2 enemy ships are inside combat radius
      // (either a squadron of 2+ ships OR multiple enemy ships converging within range).
      const enemyShipsNearB = countEnemyShipsInRadius(b);
      if (
        enemyShipsNearA < MIN_SHIPS_FOR_NAVAL_BATTLE &&
        enemyShipsNearB < MIN_SHIPS_FOR_NAVAL_BATTLE
      ) {
        continue;
      }

      pairedThisTick.add(a.id);
      pairedThisTick.add(b.id);
      engagedAny.add(a.id);
      engagedAny.add(b.id);

      // Simultaneous broadside exchange using RPS multipliers
      const fireVolley = (shooter: NavalSquadron, target: NavalSquadron) => {
        const dmgQueue: Array<{ idx: number; dmg: number }> = [];
        for (const s of shooter.ships) {
          if (s.hp <= 0) continue;
          const idx = pickNavalTargetIndex(s, target.ships);
          if (idx === -1) continue;
          const tgt = target.ships[idx];
          const mult = getNavalCounterMultiplier(s.navalClass, tgt.navalClass);
          const dmg = Math.max(4, Math.round(s.attack * mult * 1.15));
          dmgQueue.push({ idx, dmg });
        }
        return dmgQueue;
      };

      const aHits = fireVolley(a, b);
      const bHits = fireVolley(b, a);

      for (const hit of aHits) {
        const tgt = b.ships[hit.idx];
        if (!tgt) continue;
        tgt.hp = Math.max(0, tgt.hp - hit.dmg);
      }
      for (const hit of bHits) {
        const tgt = a.ships[hit.idx];
        if (!tgt) continue;
        tgt.hp = Math.max(0, tgt.hp - hit.dmg);
      }

      notices.push(
        uk
          ? `Морський бій! Ескадри ${a.countryCode} та ${b.countryCode} обмінялися залпами.`
          : `Naval battle! Squadrons of ${a.countryCode} and ${b.countryCode} exchanged fire.`
      );
      break;
    }
  }

  if (engagedAny.size === 0) {
    return {
      squadrons,
      divisions,
      notices,
      drownedDivisionsCount,
      sunkShipsCount,
      engagedSquadronIds: [],
    };
  }

  const drownedDivIds = new Set<string>();
  const survivingSquadrons: NavalSquadron[] = [];

  for (const sq of cloned) {
    const before = sq.ships.length;
    const aliveShips = sq.ships.filter((s) => s.hp > 0);
    sunkShipsCount += before - aliveShips.length;

    const carried = sq.embarkedDivisionIds ?? [];
    if (aliveShips.length === 0) {
      // Whole squadron sunk -> ALL embarked divisions drown!
      for (const divId of carried) {
        drownedDivIds.add(divId);
        drownedDivisionsCount += 1;
      }
      if (carried.length > 0) {
        notices.push(
          uk
            ? `Ескадру ${sq.countryCode} потоплено! Дивізії на борту (${carried.length}) загинули в морі.`
            : `${sq.countryCode} squadron sunk! ${carried.length} embarked division(s) lost at sea.`
        );
      } else {
        notices.push(
          uk
            ? `Ескадру ${sq.countryCode} повністю знищено в морському бою!`
            : `${sq.countryCode} squadron wiped out in naval battle!`
        );
      }
      continue;
    }

    // If some carrying ships (Transports/Battleships) sank, excess embarked divisions drown with them!
    let newCap = 0;
    for (const s of aliveShips) {
      if (s.divisionCapacity > 0) newCap += s.divisionCapacity;
    }
    let keptCarried = carried;
    if (carried.length > newCap) {
      const lost = carried.slice(newCap);
      keptCarried = carried.slice(0, newCap);
      for (const divId of lost) {
        drownedDivIds.add(divId);
        drownedDivisionsCount += 1;
      }
      notices.push(
        uk
          ? `У бою потоплено транспорт/лінкор ${sq.countryCode}: потонуло дивізій — ${lost.length}!`
          : `Transport/Battleship of ${sq.countryCode} sunk: ${lost.length} embarked division(s) drowned!`
      );
    }

    survivingSquadrons.push({
      ...sq,
      ships: aliveShips,
      embarkedDivisionIds: keptCarried,
    });
  }

  const nextDivisions =
    drownedDivIds.size > 0
      ? divisions.filter((d) => !drownedDivIds.has(d.id))
      : divisions;

  return {
    squadrons: survivingSquadrons,
    divisions: nextDivisions,
    notices,
    drownedDivisionsCount,
    sunkShipsCount,
    engagedSquadronIds: [...engagedAny],
  };
}

// ---------------------------------------------------------------------------
// HOI4 Port-City Supply Rule (Landings MUST hold a white-dot coastal port city!)
// ---------------------------------------------------------------------------

/**
 * Returns the Set of land division IDs that are currently CUT OFF from supply
 * because they are NOT connected by friendly territory to either:
 * 1) Their nation's capital province, OR
 * 2) Any white-dot coastal city (port) controlled by their nation.
 */
export function computePortCutOffDivisionIds(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  divisions: DivisionUnit[],
  portCityProvinceIds?: Set<number>
): Set<string> {
  const cutOff = new Set<string>();
  const suppliedByCountry = new Map<string, Set<number>>();

  const getSuppliedProvinces = (countryId: string): Set<number> => {
    const cached = suppliedByCountry.get(countryId);
    if (cached) return cached;

    const country = world.countryById.get(countryId);
    const supplied = new Set<number>();
    if (!country) {
      suppliedByCountry.set(countryId, supplied);
      return supplied;
    }

    const seedSet = new Set<number>();
    // 1. Country's own capital province (if still controlled)
    if (country.capitalProvinceId !== null) {
      const cap = world.provinces[country.capitalProvinceId];
      if (cap && cap.countryId === countryId) {
        seedSet.add(cap.id);
      }
    }
    // 2. Any controlled province with a BUILT Port (or legacy white-dot fallback if set omitted)
    if (portCityProvinceIds) {
      for (const pid of portCityProvinceIds) {
        const prov = world.provinces[pid];
        if (prov && prov.countryId === countryId) {
          seedSet.add(pid);
        }
      }
    } else {
      const cityIds = getCountryWhiteDotCityIds(country);
      for (const cid of cityIds) {
        const prov = world.provinces[cid];
        if (prov && prov.countryId === countryId) {
          seedSet.add(cid);
        }
      }
    }

    const queue = [...seedSet];
    for (const id of queue) supplied.add(id);

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const neighbors = worldAdj.get(cur) ?? [];
      for (const nid of neighbors) {
        if (supplied.has(nid)) continue;
        const np = world.provinces[nid];
        if (!np || np.countryId !== countryId) continue;
        supplied.add(nid);
        queue.push(nid);
      }
    }

    suppliedByCountry.set(countryId, supplied);
    return supplied;
  };

  for (const div of divisions) {
    if (div.embarkedOnSquadronId) continue;
    const prov = world.provinces[div.provinceId];
    if (!prov) continue;
    const supplied = getSuppliedProvinces(div.countryId);
    if (!supplied.has(div.provinceId)) {
      cutOff.add(div.id);
    }
  }

  return cutOff;
}

/**
 * Computes white-dot cities owned by `countryId` that have NO built Port and are
 * disconnected by land from the nation's capital and all controlled port cities.
 * Factories inside these cut-off non-port cities run at 0% efficiency!
 */
export function computeCutOffCityFactoryLoss(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  countryId: string,
  cityProvinceIds: number[],
  portCityProvinceIds: Set<number>,
  cityBuilds: Record<string, { factories?: number }>,
  totalFactories: number
): { cutOffCityIds: number[]; inactiveFactories: number } {
  const country = world.countryById.get(countryId);
  if (!country) return { cutOffCityIds: [], inactiveFactories: 0 };

  const seedSet = new Set<number>();
  if (country.capitalProvinceId !== null) {
    const cap = world.provinces[country.capitalProvinceId];
    if (cap && cap.countryId === countryId) {
      seedSet.add(cap.id);
    }
  }
  for (const pid of portCityProvinceIds) {
    const prov = world.provinces[pid];
    if (prov && prov.countryId === countryId) {
      seedSet.add(pid);
    }
  }

  const supplied = new Set<number>(seedSet);
  const queue = [...seedSet];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const neighbors = worldAdj.get(cur) ?? [];
    for (const nid of neighbors) {
      if (supplied.has(nid)) continue;
      const np = world.provinces[nid];
      if (!np || np.countryId !== countryId) continue;
      supplied.add(nid);
      queue.push(nid);
    }
  }

  const cutOffCityIds: number[] = [];
  let inactiveFactories = 0;

  for (let i = 0; i < cityProvinceIds.length; i++) {
    const pid = cityProvinceIds[i];
    const prov = world.provinces[pid];
    if (!prov || prov.countryId !== countryId) continue;
    if (supplied.has(pid)) continue;
    // This controlled city has NO Port and NO land corridor to capital or any controlled Port!
    cutOffCityIds.push(pid);
    const built = cityBuilds[String(pid)];
    inactiveFactories += Math.max(1, built?.factories ?? 1);
  }

  return {
    cutOffCityIds,
    inactiveFactories: Math.min(Math.max(0, totalFactories), inactiveFactories),
  };
}

// ---------------------------------------------------------------------------
// AI Amphibious Landing Port-City Targeting
// ---------------------------------------------------------------------------

/**
 * Teaches AI naval landings to target coastal WHITE-DOT PORT CITIES directly
 * (preferring undefended port cities first, then defended ports, else adjacent shore hexes).
 */
export function pickBestAmphibiousPortTarget(
  world: GeneratedVoronoiWorld,
  worldAdj: Map<number, number[]>,
  defenderId: string,
  divisions: DivisionUnit[],
  coastalWaterCellsByCountry: Map<string, WaterCell[]>
): VoronoiProvince | null {
  const defender = world.countryById.get(defenderId);
  if (!defender) return null;
  const coastCells = coastalWaterCellsByCountry.get(defenderId) ?? [];
  const cityIds = getCountryWhiteDotCityIds(defender);

  const isNearWater = (prov: VoronoiProvince): boolean => {
    if (coastCells.length === 0) return false;
    for (const c of coastCells) {
      if ((c.wx - prov.seedX) ** 2 + (c.wy - prov.seedY) ** 2 <= 82 * 82) return true;
    }
    return false;
  };

  const occupiedByDefender = new Set(
    divisions.filter((d) => !d.embarkedOnSquadronId && d.countryId === defenderId).map((d) => d.provinceId)
  );

  // Priority 1: Undefended coastal port city (white dot)
  for (const cid of cityIds) {
    const p = world.provinces[cid];
    if (p && p.countryId === defenderId && isNearWater(p) && !occupiedByDefender.has(cid)) {
      return p;
    }
  }
  // Priority 2: Defended coastal port city
  for (const cid of cityIds) {
    const p = world.provinces[cid];
    if (p && p.countryId === defenderId && isNearWater(p)) {
      return p;
    }
  }
  // Priority 3: Coastal hex adjacent to a port city (for immediate next-step capture!)
  for (const cid of cityIds) {
    const neighbors = worldAdj.get(cid) ?? [];
    for (const nid of neighbors) {
      const p = world.provinces[nid];
      if (p && p.countryId === defenderId && isNearWater(p)) {
        return p;
      }
    }
  }

  return null;
}
