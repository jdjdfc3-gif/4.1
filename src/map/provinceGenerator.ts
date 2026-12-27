import { Delaunay } from 'd3-delaunay';
import { feature } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-50m.json';
import { getCountryMeta, type CountryMeta } from '../data/countries';
import type { IdeologyId } from '../data/strategyData';

export type TerrainType = 'coast' | 'plains' | 'hills' | 'highlands' | 'mountains';

export interface VoronoiProvince {
  id: number;
  code: string;
  countryId: string;
  owner?: string;
  originalCountryId: string;
  countryMeta: CountryMeta;
  seedX: number;
  seedY: number;
  lon: number;
  lat: number;
  polygon: Array<[number, number]>;
  shade: number;
  elevationMeters: number;
  terrain: TerrainType;
  politicalHex: string;
  terrainHex: string;
  isCapital: boolean;
}

export interface ProjectedPolygon {
  rings: Array<Array<[number, number]>>;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  area: number;
}

export interface CountryData {
  id: string;
  meta: CountryMeta;
  polygons: ProjectedPolygon[];
  provinces: VoronoiProvince[];
  delaunay: Delaunay<number>;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  totalArea: number;
  labelX: number;
  labelY: number;
  capitalProvinceId: number;
  provinceCount: number;
  ideologyOverride?: IdeologyId;
  capitalCityName?: { en: string; uk: string };
  // Built lazily in browser for Path2D rendering
  path2d?: Path2D;
}

export interface GeneratedVoronoiWorld {
  countries: CountryData[];
  countryById: Map<string, CountryData>;
  provinces: VoronoiProvince[];
  mapWidth: number;
  mapHeight: number;
}

// High-resolution world chart coordinate space (Miller cylindrical, cropped Antarctica)
export const MAP_WIDTH = 3600;
export const MIN_LAT = -56;
export const MAX_LAT = 75;

const KY = MAP_WIDTH / (2 * Math.PI);

function millerYRaw(latDeg: number): number {
  const clamped = Math.max(-80, Math.min(80, latDeg));
  const rad = (clamped * Math.PI) / 180;
  return 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad));
}

const Y_MAX_RAW = millerYRaw(MAX_LAT);
const Y_MIN_RAW = millerYRaw(MIN_LAT);
export const MAP_HEIGHT = (Y_MAX_RAW - Y_MIN_RAW) * KY;

export function projectLonLat(lon: number, lat: number): [number, number] {
  const x = ((lon + 180) / 360) * MAP_WIDTH;
  const clampedLat = Math.max(MIN_LAT, Math.min(MAX_LAT, lat));
  const y = (Y_MAX_RAW - millerYRaw(clampedLat)) * KY;
  return [x, y];
}

export function unprojectXY(x: number, y: number): [number, number] {
  const lon = (x / MAP_WIDTH) * 360 - 180;
  const rawY = Y_MAX_RAW - y / KY;
  const lat = (2.5 * (Math.atan(Math.exp(rawY / 1.25)) - Math.PI / 4) * 180) / Math.PI;
  return [lon, lat];
}

// Major mountain range gaussians [lon, lat, sigmaLon, sigmaLat, strength]
const MOUNTAIN_RANGES: Array<[number, number, number, number, number]> = [
  [88, 32, 11, 5.5, 1.0],
  [79, 34, 7, 4.5, 0.88],
  [72, 37, 6, 4.0, 0.78],
  [48, 33, 6.5, 4.5, 0.52],
  [44, 42.5, 4.5, 1.8, 0.62],
  [10.2, 46.5, 4.2, 1.6, 0.62],
  [1.0, 42.7, 3.0, 1.0, 0.42],
  [13.5, 43.0, 2.2, 3.0, 0.34],
  [24.5, 47.2, 3.0, 2.2, 0.44],
  [20.5, 42.5, 3.2, 2.8, 0.4],
  [14.0, 63.5, 4.0, 6.5, 0.46],
  [59.5, 60.0, 2.4, 9.5, 0.38],
  [90, 49, 6.5, 3.0, 0.5],
  [135, 63, 12, 5.0, 0.42],
  [138.2, 36.2, 2.0, 2.5, 0.46],
  [-110, 42, 7.0, 12.0, 0.68],
  [-119, 37, 2.5, 5.5, 0.54],
  [-79, 38, 3.8, 7.0, 0.32],
  [-75, -5, 2.6, 8.5, 0.72],
  [-70, -18, 3.6, 8.0, 0.86],
  [-70, -34, 2.2, 10.5, 0.78],
  [38.5, 9.0, 4.5, 4.5, 0.58],
  [-4.0, 32.5, 5.5, 2.0, 0.46],
  [28.5, -29.0, 3.2, 3.2, 0.42],
  [-42, 71, 12.0, 7.0, 0.52],
  [141, -5.5, 6.5, 2.0, 0.48],
  [170.5, -43.5, 2.0, 2.8, 0.54],
];

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function stringSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function sampleElevation(lon: number, lat: number): number {
  let elev = 0.08;
  for (let i = 0; i < MOUNTAIN_RANGES.length; i++) {
    const [mlon, mlat, slon, slat, strength] = MOUNTAIN_RANGES[i];
    let dlon = Math.abs(lon - mlon);
    if (dlon > 180) dlon = 360 - dlon;
    const dlat = lat - mlat;
    const norm = (dlon * dlon) / (2 * slon * slon) + (dlat * dlat) / (2 * slat * slat);
    if (norm < 4.5) elev += strength * Math.exp(-norm);
  }
  elev += (hash2(lon * 0.25, lat * 0.25) - 0.5) * 0.14;
  return Math.max(0.03, Math.min(1.15, elev));
}

function getTerrainInfo(elev: number, lat: number): { type: TerrainType; meters: number; hex: string } {
  const absLat = Math.abs(lat);
  const meters = Math.max(15, Math.round(elev * 4400));
  if (elev > 0.72) return { type: 'mountains', meters, hex: '#b4bac2' };
  if (elev > 0.48) return { type: 'highlands', meters, hex: '#8f7d64' };
  if (elev > 0.28) return { type: 'hills', meters, hex: absLat > 58 ? '#7c8a8c' : '#6c8a58' };
  if (absLat > 60) return { type: 'plains', meters, hex: '#90a3b0' };
  if (absLat > 16 && absLat < 32 && elev < 0.3) return { type: 'plains', meters, hex: '#c2a670' };
  return { type: 'plains', meters, hex: '#588557' };
}

function pointInRing(px: number, py: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersects = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInCountryPolygons(px: number, py: number, polygons: ProjectedPolygon[]): boolean {
  for (let p = 0; p < polygons.length; p++) {
    const poly = polygons[p];
    if (px < poly.minX || px > poly.maxX || py < poly.minY || py > poly.maxY) continue;
    if (!pointInRing(px, py, poly.rings[0])) continue;
    let inHole = false;
    for (let h = 1; h < poly.rings.length; h++) {
      if (pointInRing(px, py, poly.rings[h])) {
        inHole = true;
        break;
      }
    }
    if (!inHole) return true;
  }
  return false;
}

/**
 * Splits any ring crossing the antimeridian (e.g. Russia's Chukotka or Fiji)
 * into clean Eastern (lon >= 0) and Western (lon <= 0) closed lon/lat rings
 * so NO polygon is ever dropped or drawn with horizontal wrap streaks!
 */
function splitAntimeridianRing(ring: number[][]): number[][][] {
  if (ring.length < 3) return [];
  let minLon = Infinity;
  let maxLon = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const lon = ring[i][0];
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  }
  if (maxLon - minLon <= 240) {
    return [ring];
  }

  // Separate vertices into Eastern hemisphere (lon >= 0, clamped near 180)
  // and Western hemisphere (lon < 0, clamped near -180) by cutting on jump edges
  const eastParts: number[][] = [];
  const westParts: number[][] = [];
  let lastSide: 'E' | 'W' | null = null;

  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    const side: 'E' | 'W' = lon >= 0 ? 'E' : 'W';
    if (lastSide && lastSide !== side && Math.abs(lon - ring[i - 1][0]) > 180) {
      const prevLat = ring[i - 1][1];
      const midLat = (prevLat + lat) * 0.5;
      if (lastSide === 'E') {
        eastParts.push([180, midLat]);
        westParts.push([-180, midLat]);
      } else {
        westParts.push([-180, midLat]);
        eastParts.push([180, midLat]);
      }
    }
    if (side === 'E') eastParts.push([lon, lat]);
    else westParts.push([lon, lat]);
    lastSide = side;
  }

  const out: number[][][] = [];
  if (eastParts.length >= 3) {
    // Close East ring cleanly along the 180° meridian
    eastParts.push(eastParts[0]);
    out.push(eastParts);
  }
  if (westParts.length >= 3) {
    westParts.push(westParts[0]);
    out.push(westParts);
  }
  return out;
}

function ringAreaAndBounds(ring: Array<[number, number]>): {
  area: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let area = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    area += (ring[j][0] + xi) * (ring[j][1] - yi);
    if (xi < minX) minX = xi;
    if (xi > maxX) maxX = xi;
    if (yi < minY) minY = yi;
    if (yi > maxY) maxY = yi;
  }
  return { area: Math.abs(area * 0.5), minX, maxX, minY, maxY };
}

function projectCountryPolygon(rawRings: number[][][]): ProjectedPolygon[] {
  if (rawRings.length === 0) return [];
  const exteriorParts = splitAntimeridianRing(rawRings[0]);
  const projectedHoles: Array<Array<[number, number]>> = [];
  for (let h = 1; h < rawRings.length; h++) {
    const splitHoles = splitAntimeridianRing(rawRings[h]);
    for (const sh of splitHoles) {
      if (sh.length >= 3) {
        projectedHoles.push(sh.map(([lon, lat]) => projectLonLat(lon, lat)));
      }
    }
  }

  const results: ProjectedPolygon[] = [];
  for (const ext of exteriorParts) {
    if (ext.length < 3) continue;
    const projExt = ext.map(([lon, lat]) => projectLonLat(lon, lat));
    const { area, minX, maxX, minY, maxY } = ringAreaAndBounds(projExt);
    if (area < 0.0005) continue;

    // Attach only holes whose bbox overlaps this exterior part
    const rings: Array<Array<[number, number]>> = [projExt];
    for (const hole of projectedHoles) {
      const hb = ringAreaAndBounds(hole);
      if (hb.maxX >= minX && hb.minX <= maxX && hb.maxY >= minY && hb.minY <= maxY) {
        rings.push(hole);
      }
    }
    results.push({ rings, minX, maxX, minY, maxY, area });
  }
  return results;
}

function polygonCentroid(ring: Array<[number, number]>): [number, number] {
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < ring.length; i++) {
    sx += ring[i][0];
    sy += ring[i][1];
  }
  return [sx / ring.length, sy / ring.length];
}

function targetProvinceCount(area: number, countryCode?: string): number {
  // Generous HOI4-style subdivision:
  // Russia (RU): ~420 provinces so cells match European/Ukrainian hex scale!
  // Other huge giants (US, CN, CA, AU, BR): up to ~260 provinces
  // Medium-large (Ukraine ~4k px²): ~28–36 provinces
  // Small European (Albania, Moldova, Belgium): 5–8 provinces
  if (area <= 0) return 4;
  if (countryCode === 'RU') {
    return 420;
  }
  const count = Math.round(Math.pow(area, 0.50) * 0.46);
  return Math.max(4, Math.min(260, count));
}

function generateSeedsForCountry(
  polygons: ProjectedPolygon[],
  totalArea: number,
  seedKey: string,
  countryCode?: string
): Array<[number, number]> {
  const rand = seededRand(stringSeed(seedKey));
  const desired = targetProvinceCount(totalArea, countryCode);

  // Pick largest polygon first for fallback seeding
  const sorted = [...polygons].sort((a, b) => b.area - a.area);
  const seeds: Array<[number, number]> = [];

  // Approximate Poisson spacing from area / desired (tighter for Russia to avoid giant frontier cells!)
  const spacingMult = countryCode === 'RU' ? 0.56 : 0.72;
  const idealSpacing = Math.sqrt(Math.max(1, totalArea) / desired) * spacingMult;
  const minDistSq = idealSpacing * idealSpacing;

  // Allocate proportional seeds across polygons
  for (const poly of sorted) {
    if (poly.area < totalArea * 0.01 && seeds.length >= 2) continue;
    const quota = Math.max(
      poly === sorted[0] ? Math.min(desired, 4) : 1,
      Math.round((poly.area / totalArea) * desired)
    );
    const pw = poly.maxX - poly.minX;
    const ph = poly.maxY - poly.minY;
    let added = 0;
    const maxAttempts = quota * 45 + 60;

    for (let attempt = 0; attempt < maxAttempts && added < quota; attempt++) {
      const rx = poly.minX + rand() * pw;
      const ry = poly.minY + rand() * ph;
      if (!pointInRing(rx, ry, poly.rings[0])) continue;

      let inHole = false;
      for (let h = 1; h < poly.rings.length; h++) {
        if (pointInRing(rx, ry, poly.rings[h])) {
          inHole = true;
          break;
        }
      }
      if (inHole) continue;

      // Enforce clean organic spacing (relax threshold if struggling)
      const relaxFactor = attempt > maxAttempts * 0.55 ? 0.3 : 1.0;
      let tooClose = false;
      for (let s = 0; s < seeds.length; s++) {
        const dx = seeds[s][0] - rx;
        const dy = seeds[s][1] - ry;
        if (dx * dx + dy * dy < minDistSq * relaxFactor) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      seeds.push([rx, ry]);
      added++;
    }
  }

  // GUARANTEE at least 4 distinct Voronoi seeds per country (even for micro-states!)
  const main = sorted[0];
  const [cx, cy] = polygonCentroid(main.rings[0]);
  const spreadX = Math.max(2.2, (main.maxX - main.minX) * 0.28);
  const spreadY = Math.max(2.2, (main.maxY - main.minY) * 0.28);
  const fallbackOffsets: Array<[number, number]> = [
    [-0.75, -0.55],
    [0.75, -0.45],
    [-0.55, 0.72],
    [0.65, 0.6],
  ];
  let idx = 0;
  while (seeds.length < 4) {
    const [ox, oy] = fallbackOffsets[idx % 4];
    const px = cx + ox * spreadX + (rand() - 0.5) * spreadX * 0.2;
    const py = cy + oy * spreadY + (rand() - 0.5) * spreadY * 0.2;
    seeds.push([px, py]);
    idx++;
  }

  return seeds;
}

export function buildCountryPath2D(country: CountryData): Path2D {
  const path = new Path2D();
  for (let p = 0; p < country.polygons.length; p++) {
    const rings = country.polygons[p].rings;
    for (let r = 0; r < rings.length; r++) {
      const ring = rings[r];
      if (ring.length < 3) continue;
      path.moveTo(ring[0][0], ring[0][1]);
      for (let i = 1; i < ring.length; i++) {
        path.lineTo(ring[i][0], ring[i][1]);
      }
      path.closePath();
    }
  }
  return path;
}

let cachedWorld: GeneratedVoronoiWorld | null = null;

export function buildVoronoiWorldMap(): GeneratedVoronoiWorld {
  if (cachedWorld) return cachedWorld;

  const geo = feature(countriesAtlas, countriesAtlas.objects.countries) as unknown as {
    type: 'FeatureCollection';
    features: Array<{
      id?: string | number;
      properties?: { name?: string };
      geometry: {
        type: 'Polygon' | 'MultiPolygon';
        coordinates: unknown;
      } | null;
    }>;
  };

  const countries: CountryData[] = [];
  const countryById = new Map<string, CountryData>();
  const allProvinces: VoronoiProvince[] = [];

  const groupedFeatures = new Map<string, { name?: string; polygons: ProjectedPolygon[] }>();

  for (const feat of geo.features) {
    if (!feat.geometry) continue;
    const rawId = feat.id != null ? String(feat.id) : feat.properties?.name ?? '000';
    // Skip Antarctica to keep the strategic modern map focused on inhabited continents
    if (rawId === '010' || feat.properties?.name === 'Antarctica') continue;

    const polygons: ProjectedPolygon[] = [];
    if (feat.geometry.type === 'Polygon') {
      const coords = feat.geometry.coordinates as number[][][];
      polygons.push(...projectCountryPolygon(coords));
    } else if (feat.geometry.type === 'MultiPolygon') {
      const multi = feat.geometry.coordinates as number[][][][];
      for (const coords of multi) {
        polygons.push(...projectCountryPolygon(coords));
      }
    }

    if (polygons.length === 0) continue;

    const existing = groupedFeatures.get(rawId);
    if (existing) {
      existing.polygons.push(...polygons);
      if (!existing.name && feat.properties?.name) {
        existing.name = feat.properties.name;
      }
    } else {
      groupedFeatures.set(rawId, {
        name: feat.properties?.name,
        polygons,
      });
    }
  }

  for (const [rawId, entry] of groupedFeatures) {
    const meta = getCountryMeta(rawId, entry.name);
    const polygons = entry.polygons;

    // Inflate ultra-tiny micro-states (e.g. Vatican City, Monaco, San Marino)
    // into crisp clickable octagonal enclaves centered on their real geography
    const rawTotalArea = polygons.reduce((acc, p) => acc + p.area, 0);
    if (rawTotalArea < 6.5) {
      const largest = [...polygons].sort((a, b) => b.area - a.area)[0];
      const [cx, cy] = polygonCentroid(largest.rings[0]);
      const radius = rawId === '336' ? 2.15 : rawId === '492' ? 2.0 : 2.3;
      const sides = 10;
      const ring: Array<[number, number]> = [];
      for (let s = 0; s < sides; s++) {
        const ang = (s / sides) * Math.PI * 2;
        ring.push([cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius]);
      }
      const { area, minX: rx1, maxX: rx2, minY: ry1, maxY: ry2 } = ringAreaAndBounds(ring);
      polygons.length = 0;
      polygons.push({
        rings: [ring],
        minX: rx1,
        maxX: rx2,
        minY: ry1,
        maxY: ry2,
        area,
      });
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let totalArea = 0;
    let largestPoly = polygons[0];

    for (const poly of polygons) {
      if (poly.minX < minX) minX = poly.minX;
      if (poly.maxX > maxX) maxX = poly.maxX;
      if (poly.minY < minY) minY = poly.minY;
      if (poly.maxY > maxY) maxY = poly.maxY;
      totalArea += poly.area;
      if (poly.area > largestPoly.area) largestPoly = poly;
    }

    // Generate organic Voronoi province seeds inside the country
    const seeds = generateSeedsForCountry(polygons, totalArea, `${rawId}:${meta.code}`, meta.code);
    const pad = Math.max(8, Math.min(40, (maxX - minX) * 0.08));
    const delaunay = Delaunay.from(seeds);
    const voronoi = delaunay.voronoi([minX - pad, minY - pad, maxX + pad, maxY + pad]);

    // Label sits cleanly inside the largest mainland polygon (e.g. Russia's mainland, France's metro)
    const [labelX, labelY] = polygonCentroid(largestPoly.rings[0]);

    // Pick the province closest to the largest mainland centroid as the capital hub
    const capitalIdx = delaunay.find(labelX, labelY);
    const rand = seededRand(stringSeed(`shade:${rawId}`));

    const countryProvinces: VoronoiProvince[] = [];
    for (let i = 0; i < seeds.length; i++) {
      const rawCell = voronoi.cellPolygon(i);
      if (!rawCell) continue;
      const polygon: Array<[number, number]> = rawCell.map((pt) => [pt[0], pt[1]]);
      const [sx, sy] = seeds[i];
      const [lon, lat] = unprojectXY(sx, sy);
      const elev = sampleElevation(lon, lat);
      const terrainInfo = getTerrainInfo(elev, lat);

      // Subtle distinct shade variation across provinces just like HOI4 / the screenshot!
      const shade = 0.85 + rand() * 0.30;

      const province: VoronoiProvince = {
        id: allProvinces.length,
        code: `${meta.code}-${String(i + 1).padStart(2, '0')}`,
        countryId: rawId,
        owner: rawId,
        originalCountryId: rawId,
        countryMeta: meta,
        seedX: sx,
        seedY: sy,
        lon,
        lat,
        polygon,
        shade,
        elevationMeters: terrainInfo.meters,
        terrain: terrainInfo.type,
        politicalHex: meta.color,
        terrainHex: terrainInfo.hex,
        isCapital: i === capitalIdx,
      };
      countryProvinces.push(province);
      allProvinces.push(province);
    }

    const countryData: CountryData = {
      id: rawId,
      meta,
      polygons,
      provinces: countryProvinces,
      delaunay,
      minX,
      maxX,
      minY,
      maxY,
      totalArea,
      labelX,
      labelY,
      capitalProvinceId: countryProvinces[capitalIdx]?.id ?? countryProvinces[0]?.id ?? 0,
      provinceCount: countryProvinces.length,
    };

    countries.push(countryData);
    countryById.set(rawId, countryData);
  }

  // Sort larger countries first so smaller enclaves/states always draw cleanly & win click picking
  countries.sort((a, b) => b.totalArea - a.totalArea);

  cachedWorld = {
    countries,
    countryById,
    provinces: allProvinces,
    mapWidth: MAP_WIDTH,
    mapHeight: MAP_HEIGHT,
  };

  return cachedWorld;
}

export function findProvinceAtWorldXY(
  world: GeneratedVoronoiWorld,
  wx: number,
  wy: number
): { country: CountryData; province: VoronoiProvince } | null {
  // 1. Check dynamic countries (e.g. Free States / rebels with polygons: []) directly via exact hex polygons
  for (let i = world.countries.length - 1; i >= 0; i--) {
    const c = world.countries[i];
    if (c.provinceCount <= 0 || c.polygons.length > 0 || c.provinces.length === 0) continue;
    if (wx < c.minX || wx > c.maxX || wy < c.minY || wy > c.maxY) continue;
    for (let p = 0; p < c.provinces.length; p++) {
      const prov = c.provinces[p];
      if (prov.polygon.length >= 3 && pointInRing(wx, wy, prov.polygon)) {
        const liveCountry = world.countryById.get(prov.countryId) ?? c;
        if (liveCountry.provinceCount > 0) {
          return { country: liveCountry, province: prov };
        }
      }
    }
  }

  // 2. Check original countries (reverse of largest-first sort so enclaves win!)
  for (let i = world.countries.length - 1; i >= 0; i--) {
    const c = world.countries[i];
    if (c.provinceCount <= 0 || c.polygons.length === 0 || c.provinces.length === 0) continue;
    if (wx < c.minX || wx > c.maxX || wy < c.minY || wy > c.maxY) continue;
    if (!pointInCountryPolygons(wx, wy, c.polygons)) continue;
    const localIdx = c.delaunay.find(wx, wy);
    const prov = c.provinces[localIdx];
    if (prov && prov.polygon.length >= 3 && pointInRing(wx, wy, prov.polygon)) {
      const liveId = prov.owner ?? prov.countryId;
      const liveCountry = world.countryById.get(liveId) ?? c;
      if (liveCountry.provinceCount > 0) {
        return { country: liveCountry, province: prov };
      }
    }
    // Safety fallback inside the country's bbox if Delaunay index was shifted by captures/splits
    for (let p = 0; p < c.provinces.length; p++) {
      const candidate = c.provinces[p];
      if (candidate.polygon.length >= 3 && pointInRing(wx, wy, candidate.polygon)) {
        const liveId = candidate.owner ?? candidate.countryId;
        const liveCountry = world.countryById.get(liveId) ?? c;
        if (liveCountry.provinceCount > 0) {
          return { country: liveCountry, province: candidate };
        }
      }
    }
  }

  // 3. Fallback over vanished original countries' coastline polygons (for hexes ceded to victor or Free State)
  for (const c of world.countryById.values()) {
    if (c.provinceCount > 0 || c.polygons.length === 0) continue;
    if (wx < c.minX || wx > c.maxX || wy < c.minY || wy > c.maxY) continue;
    if (!pointInCountryPolygons(wx, wy, c.polygons)) continue;
    for (let i = 0; i < world.provinces.length; i++) {
      const prov = world.provinces[i];
      if (prov.polygon.length >= 3 && pointInRing(wx, wy, prov.polygon)) {
        const liveId = prov.owner ?? prov.countryId;
        const liveCountry = world.countryById.get(liveId);
        if (liveCountry && liveCountry.provinceCount > 0) {
          return { country: liveCountry, province: prov };
        }
      }
    }
  }
  return null;
}
