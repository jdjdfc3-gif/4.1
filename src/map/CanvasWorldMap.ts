import { getCityInfrastructure, MAJOR_CITIES, type MajorCity } from '../data/cities';
import {
  buildCountryPath2D,
  findProvinceAtWorldXY,
  projectLonLat,
  type CountryData,
  type GeneratedVoronoiWorld,
  type VoronoiProvince,
} from './provinceGenerator';
import type { Language } from '../data/content';
import type { ActiveBattle } from './combatSystem';
import { getProvinceById, type DivisionUnit } from './divisionMovement';
import { NAVAL_ENGAGEMENT_RADIUS, type NavalSquadron } from './navalSystem';
import { drawLandUnitModel } from './unitModels';
import type { DroneGroup } from '../game/droneSystem';
import type { AirSquadronGroup } from '../game/airforceSystem';
import { drawDroneGroupOnCanvas } from './droneCanvasModels';
import type { TileProjectState } from '../data/strategyData';

export interface PlacedCity extends MajorCity {
  x: number;
  y: number;
  provinceId: number | null;
}

export type MapColorMode = 'political' | 'terrain';

export interface CameraTarget {
  x: number;
  y: number;
  zoom: number;
}

export const REGION_TARGETS: Record<string, CameraTarget> = {
  world: { x: 1800, y: 540, zoom: 0.42 },
  europe: { x: 1960, y: 390, zoom: 2.0 },
  ukraine: { x: 2110, y: 415, zoom: 3.4 },
  americas: { x: 960, y: 610, zoom: 0.72 },
  asia: { x: 2740, y: 440, zoom: 0.84 },
};

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = parseHex(hex);
  const cr = Math.max(0, Math.min(255, Math.round(r * factor)));
  const cg = Math.max(0, Math.min(255, Math.round(g * factor)));
  const cb = Math.max(0, Math.min(255, Math.round(b * factor)));
  return `rgb(${cr}, ${cg}, ${cb})`;
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/**
 * Draws a crisp stylized pier + anchor port marker next to a coastal city dot/star.
 * Rendered for ALL nations (own, enemy, and neutral) so fleets and landing ports are always visible.
 */
function drawPortCityIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  isOwn: boolean,
  isEnemy: boolean,
  isSelected: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  // Dark backing badge for high contrast against any country tint
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = isSelected
    ? 'rgba(28, 52, 82, 0.96)'
    : isEnemy
      ? 'rgba(66, 22, 26, 0.92)'
      : isOwn
        ? 'rgba(16, 44, 70, 0.94)'
        : 'rgba(14, 24, 38, 0.9)';
  ctx.fill();
  ctx.strokeStyle = isSelected
    ? '#ffe082'
    : isEnemy
      ? '#f87171'
      : isOwn
        ? '#7dd3fc'
        : '#cbd5e1';
  ctx.lineWidth = Math.max(0.8, size * 0.16);
  ctx.stroke();

  // Tiny wooden pier deck bar at the bottom of the badge
  const pierY = size * 0.42;
  ctx.strokeStyle = '#d6b47c';
  ctx.lineWidth = Math.max(0.9, size * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.56, pierY);
  ctx.lineTo(size * 0.56, pierY);
  ctx.stroke();

  // Crisp anchor silhouette standing above the pier
  const aColor = isSelected ? '#fff0a6' : isEnemy ? '#fecaca' : isOwn ? '#bae6fd' : '#f1f5f9';
  ctx.strokeStyle = aColor;
  ctx.lineWidth = Math.max(0.9, size * 0.17);
  ctx.lineJoin = 'round';

  // Top ring
  ctx.beginPath();
  ctx.arc(0, -size * 0.42, size * 0.14, 0, Math.PI * 2);
  ctx.stroke();

  // Shaft
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.28);
  ctx.lineTo(0, size * 0.26);
  ctx.stroke();

  // Crossbar
  ctx.beginPath();
  ctx.moveTo(-size * 0.26, -size * 0.12);
  ctx.lineTo(size * 0.26, -size * 0.12);
  ctx.stroke();

  // Anchor fluke curve
  ctx.beginPath();
  ctx.arc(0, -size * 0.04, size * 0.38, Math.PI * 0.22, Math.PI * 0.78);
  ctx.stroke();

  ctx.restore();
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates a seamless mottled painterly land grain texture matching the
 * tactile frosted-rock/forest strategy-map look.
 */
function createLandTextureCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  let s = 1337;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Large soft mottled terrain patches
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 24;
    const light = rand() > 0.48;
    const alpha = 0.04 + rand() * 0.08;
    ctx.fillStyle = light
      ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
      : `rgba(18, 26, 36, ${alpha.toFixed(3)})`;
    // Tile wrap across edges for seamless pattern
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Fine frosty/topographic micro-specks
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.5;
    const h = 1 + rand() * 3.5;
    const bright = rand() > 0.42;
    ctx.fillStyle = bright ? 'rgba(255,255,255,0.11)' : 'rgba(10,16,24,0.12)';
    ctx.fillRect(x, y, w, h);
  }

  return c;
}

/**
 * Generates a vibrant cerulean-azure mottled water texture with subtle
 * sunlit caustics/ripples for the ocean backdrop.
 */
function createOceanTextureCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1b64a6';
  ctx.fillRect(0, 0, size, size);

  let s = 4242;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 36;
    const lighter = rand() > 0.46;
    ctx.fillStyle = lighter ? 'rgba(92, 184, 238, 0.065)' : 'rgba(10, 44, 88, 0.09)';
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return c;
}

export interface CanvasMapCallbacks {
  onHoverProvince: (
    country: CountryData | null,
    province: VoronoiProvince | null,
    city: MajorCity | null
  ) => void;
  onSelectProvince: (
    country: CountryData | null,
    province: VoronoiProvince | null,
    city: MajorCity | null
  ) => void;
  onSelectDivision?: (division: DivisionUnit | null) => void;
  onOrderMoveDivision?: (divisionId: string, targetProvinceId: number) => void;
  onSelectSquadron?: (squadron: NavalSquadron | null) => void;
  onOrderMoveSquadron?: (squadronId: string, wx: number, wy: number) => void;
  onOrderDockSquadron?: (squadronId: string, provinceId: number) => void;
  onBombardProvince?: (squadronId: string, targetProvinceId: number) => void;
  onInspectSquadron?: (squadron: NavalSquadron) => void;
  onSelectDroneTargetProvince?: (provinceId: number) => void;
  onSelectDroneGroup?: (group: DroneGroup | null) => void;
}

export class CanvasWorldMap {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private world: GeneratedVoronoiWorld;
  private callbacks: CanvasMapCallbacks;

  private landPattern: CanvasPattern | null;
  private oceanPattern: CanvasPattern | null;
  private shadeCachePol = new Map<number, string>();
  private shadeCacheTer = new Map<number, string>();
  private cities: PlacedCity[] = [];
  private cityByProvinceId = new Map<number, MajorCity>();

  // Camera state
  private camX = REGION_TARGETS.world.x;
  private camY = REGION_TARGETS.world.y;
  private zoom = REGION_TARGETS.world.zoom;
  private goal: CameraTarget | null = null;

  private colorMode: MapColorMode = 'political';
  private reliefDepth = 65; // 0..100 -> controls 2.5D coastline extrusion depth
  private language: Language = 'uk';

  private hoveredProvince: VoronoiProvince | null = null;
  private hoveredCountry: CountryData | null = null;
  private selectedProvince: VoronoiProvince | null = null;
  private selectedCountry: CountryData | null = null;
  private activePlayerCountryId: string | null = null;

  // 2.5D division units, naval squadrons, battles, captures & selection
  private divisions: DivisionUnit[] = [];
  private navalSquadrons: NavalSquadron[] = [];
  private selectedSquadronId: string | null = null;
  private bombardRangeProvinceIds = new Set<number>();
  private builtPortProvinceIds = new Set<number>();
  private cutOffCityProvinceIds = new Set<number>();
  private droneGroups: DroneGroup[] = [];
  private airSquadrons: AirSquadronGroup[] = [];
  private selectedDroneGroupId: string | null = null;
  private droneRangeOverlay: {
    x: number;
    y: number;
    radiusPx: number;
    targetProvinceId: number | null;
    regionProvinceIds?: number[];
  } | null = null;
  private battles: ActiveBattle[] = [];
  private tileProjects: Record<string, TileProjectState> = {};
  private capturedProvinceIds = new Set<number>();
  private dirtyBorderCountryIds = new Set<string>();
  private bordersDirty = true;
  private cachedDynamicBorderPath: Path2D | null = null;
  private cachedDynamicEdgesByOwner = new Map<string, Path2D>();
  private baseLandMasks: Array<{
    id: string;
    path2d: Path2D;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    fallbackColor: string;
    provinces: VoronoiProvince[];
  }> = [];
  private worldAdj: Map<number, number[]> | null = null;
  private warEnemyIds = new Set<string>();
  private alliedCountryIds = new Set<string>();
  private activeMissileStrikes: Array<{
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    startedAt: number;
    durationMs: number;
    tier: 1 | 2 | 3;
  }> = [];
  private selectedDivisionId: string | null = null;
  private animTime = 0;

  // Input tracking
  private isDragging = false;
  private dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
  private dragMoved = false;
  private keysPressed = new Set<string>();

  private width = 1;
  private height = 1;
  private dpr = 1;
  private rafId = 0;
  private lastTime = performance.now();
  private disposed = false;

  constructor(
    container: HTMLElement,
    world: GeneratedVoronoiWorld,
    language: Language,
    callbacks: CanvasMapCallbacks
  ) {
    this.container = container;
    this.world = world;
    this.language = language;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'block h-full w-full touch-none';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;

    // Build reusable Path2D & permanent base land masks for every original country
    // so NO land hex can ever vanish into blue ocean when its owner capitulates or splits!
    for (const country of world.countries) {
      if (!country.path2d) {
        country.path2d = buildCountryPath2D(country);
      }
      if (country.path2d) {
        this.baseLandMasks.push({
          id: country.id,
          path2d: country.path2d,
          minX: country.minX,
          maxX: country.maxX,
          minY: country.minY,
          maxY: country.maxY,
          fallbackColor: country.meta.color,
          provinces: [...country.provinces],
        });
      }
    }

    // Precompute province fill shades once
    for (const p of world.provinces) {
      this.shadeCachePol.set(p.id, shadeHex(p.politicalHex, p.shade));
      this.shadeCacheTer.set(p.id, shadeHex(p.terrainHex, p.shade));
    }

    // Project real major provincial cities & map them to their containing provinces
    for (const city of MAJOR_CITIES) {
      const [cx, cy] = projectLonLat(city.lon, city.lat);
      const hit = findProvinceAtWorldXY(world, cx, cy);
      let provinceId: number | null = hit?.province.id ?? null;

      // Fallback match by country code if coastal city sits slightly off polygon edge
      if (provinceId === null) {
        const matchCountry = world.countries.find((c) => c.meta.code === city.countryCode);
        if (matchCountry) {
          const idx = matchCountry.delaunay.find(cx, cy);
          provinceId = matchCountry.provinces[idx]?.id ?? null;
        }
      }

      this.cities.push({ ...city, x: cx, y: cy, provinceId });
      if (provinceId !== null) {
        const prev = this.cityByProvinceId.get(provinceId);
        // Prefer capitals / tier 1 cities if two share one province
        if (!prev || (city.isCapital && !prev.isCapital) || city.tier < prev.tier) {
          this.cityByProvinceId.set(provinceId, city);
        }
      }
    }

    // Safety guarantee: every remaining country with provinces still receives a golden capital star!
    const capitalsPresent = new Set(
      this.cities.filter((c) => c.isCapital).map((c) => c.countryCode)
    );
    for (const country of world.countries) {
      if (capitalsPresent.has(country.meta.code) || country.provinces.length === 0) continue;
      const capProv =
        country.provinces.find((p) => p.id === country.capitalProvinceId) ??
        country.provinces.find((p) => p.isCapital) ??
        country.provinces[0];
      if (!capProv) continue;
      const syntheticCap: MajorCity = {
        en: country.meta.en,
        uk: country.meta.uk,
        countryCode: country.meta.code,
        lon: capProv.lon,
        lat: capProv.lat,
        tier: 1,
        isCapital: true,
      };
      this.cities.push({
        ...syntheticCap,
        x: capProv.seedX,
        y: capProv.seedY,
        provinceId: capProv.id,
      });
      if (!this.cityByProvinceId.has(capProv.id)) {
        this.cityByProvinceId.set(capProv.id, syntheticCap);
      }
      capitalsPresent.add(country.meta.code);
    }

    this.landPattern = this.ctx.createPattern(createLandTextureCanvas(), 'repeat');
    this.oceanPattern = this.ctx.createPattern(createOceanTextureCanvas(), 'repeat');

    this.handleResize();
    // Fit entire world cleanly on initial load
    const fitZoom = Math.min(this.width / (world.mapWidth * 0.96), this.height / (world.mapHeight * 0.98));
    this.zoom = Math.max(0.28, fitZoom);
    this.camX = world.mapWidth * 0.5;
    this.camY = world.mapHeight * 0.48;

    this.bindEvents();
    this.requestDraw();
  }

  public setLanguage(language: Language) {
    this.language = language;
    this.requestDraw();
  }

  public setColorMode(mode: MapColorMode) {
    if (this.colorMode === mode) return;
    this.colorMode = mode;
    this.requestDraw();
  }

  public setReliefDepth(depth: number) {
    this.reliefDepth = Math.max(0, Math.min(100, depth));
    this.requestDraw();
  }

  public flyToPreset(presetKey: keyof typeof REGION_TARGETS) {
    const t = REGION_TARGETS[presetKey];
    if (!t) return;
    if (presetKey === 'world') {
      const fitZoom = Math.min(
        this.width / (this.world.mapWidth * 0.96),
        this.height / (this.world.mapHeight * 0.98)
      );
      this.goal = {
        x: this.world.mapWidth * 0.5,
        y: this.world.mapHeight * 0.48,
        zoom: Math.max(0.26, fitZoom),
      };
    } else {
      this.goal = { ...t };
    }
    this.requestDraw();
  }

  public zoomBy(factor: number) {
    const nextZoom = Math.max(0.25, Math.min(16, this.zoom * factor));
    this.goal = { x: this.camX, y: this.camY, zoom: nextZoom };
    this.requestDraw();
  }

  public clearSelection() {
    this.selectedProvince = null;
    this.selectedCountry = null;
    this.callbacks.onSelectProvince(null, null, null);
    this.requestDraw();
  }

  public setActivePlayerCountry(countryId: string | null, flyTo = false) {
    this.activePlayerCountryId = countryId;
    if (countryId && flyTo) {
      this.flyToCountry(countryId, true);
    } else {
      this.requestDraw();
    }
  }

  public setDivisions(divisions: DivisionUnit[]) {
    this.divisions = divisions;
    this.requestDraw();
  }

  public setBattles(battles: ActiveBattle[]) {
    this.battles = battles;
    this.requestDraw();
  }

  public setWarEnemyIds(ids: Iterable<string>) {
    this.warEnemyIds = new Set(ids);
  }

  public setAlliedCountryIds(ids: Iterable<string>) {
    this.alliedCountryIds = new Set(ids);
  }

  public triggerMissileStrike(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    tier: 1 | 2 | 3
  ) {
    this.activeMissileStrikes.push({
      fromX,
      fromY,
      toX,
      toY,
      startedAt: performance.now(),
      durationMs: 1100,
      tier,
    });
    this.requestDraw();
  }

  public recolorProvince(provinceId: number, newColor: string, oldOwnerId?: string) {
    const prov = this.world.provinces[provinceId];
    if (!prov) return;
    if (oldOwnerId) this.dirtyBorderCountryIds.add(oldOwnerId);
    if (prov.countryId) this.dirtyBorderCountryIds.add(prov.countryId);
    this.shadeCachePol.set(provinceId, shadeHex(newColor, prov.shade));
    this.capturedProvinceIds.add(provinceId);
    this.bordersDirty = true;
    this.requestDraw();
  }

  public hasCityAtProvince(provinceId: number): boolean {
    return this.cityByProvinceId.has(provinceId);
  }

  public isCityProvincePort(provinceId: number): boolean {
    if (this.builtPortProvinceIds.has(provinceId)) return true;
    const city = this.cityByProvinceId.get(provinceId);
    return !!city && getCityInfrastructure(city).hasPort;
  }

  public getDefaultPortProvinceIds(): Set<number> {
    const out = new Set<number>();
    for (let i = 0; i < this.cities.length; i++) {
      const c = this.cities[i];
      if (c.provinceId !== null && getCityInfrastructure(c).hasPort) {
        out.add(c.provinceId);
      }
    }
    return out;
  }

  public getAllCityProvinceIds(): number[] {
    return [...this.cityByProvinceId.keys()];
  }

  public registerDynamicCountry(countryId: string) {
    this.dirtyBorderCountryIds.add(countryId);
    const country = this.world.countryById.get(countryId);
    if (country && country.provinces.length > 0) {
      const color = country.meta.color;
      for (const p of country.provinces) {
        this.shadeCachePol.set(p.id, shadeHex(color, p.shade));
        this.capturedProvinceIds.add(p.id);
      }
    }
    this.bordersDirty = true;
    this.requestDraw();
  }

  public removeCountryContour(countryId: string) {
    const dead = this.world.countryById.get(countryId);
    if (dead) {
      dead.path2d = undefined;
    }
    this.dirtyBorderCountryIds.add(countryId);
    this.bordersDirty = true;
    this.requestDraw();
  }

  public promoteProvinceCapital(
    provinceId: number,
    country: CountryData,
    cityName?: { en: string; uk: string }
  ) {
    const prov = this.world.provinces[provinceId];
    if (!prov) return;
    prov.isCapital = true;
    const existing = this.cities.find((c) => c.provinceId === provinceId);
    if (existing) {
      existing.isCapital = true;
      existing.tier = 1;
      existing.countryCode = country.meta.code;
      this.cityByProvinceId.set(provinceId, existing);
    } else {
      const capCity: MajorCity = {
        en: cityName?.en ?? country.meta.en,
        uk: cityName?.uk ?? country.meta.uk,
        countryCode: country.meta.code,
        lon: prov.lon,
        lat: prov.lat,
        tier: 1,
        isCapital: true,
      };
      this.cities.push({
        ...capCity,
        x: prov.seedX,
        y: prov.seedY,
        provinceId,
      });
      this.cityByProvinceId.set(provinceId, capCity);
    }
    this.dirtyBorderCountryIds.add(country.id);
    this.bordersDirty = true;
    this.requestDraw();
  }

  public setWorldAdjacency(adj: Map<number, number[]>) {
    this.worldAdj = adj;
    this.bordersDirty = true;
  }

  private rebuildDynamicBorderEdges() {
    this.bordersDirty = false;
    this.cachedDynamicBorderPath = null;
    this.cachedDynamicEdgesByOwner.clear();
    if (this.dirtyBorderCountryIds.size === 0 || !this.worldAdj) return;

    const allPath = new Path2D();
    const byOwner = new Map<string, Path2D>();
    let edgeCount = 0;

    const addEdge = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      ownerA: string,
      ownerB: string | null
    ) => {
      allPath.moveTo(x0, y0);
      allPath.lineTo(x1, y1);
      let pA = byOwner.get(ownerA);
      if (!pA) {
        pA = new Path2D();
        byOwner.set(ownerA, pA);
      }
      pA.moveTo(x0, y0);
      pA.lineTo(x1, y1);
      if (ownerB && ownerB !== ownerA) {
        let pB = byOwner.get(ownerB);
        if (!pB) {
          pB = new Path2D();
          byOwner.set(ownerB, pB);
        }
        pB.moveTo(x0, y0);
        pB.lineTo(x1, y1);
      }
      edgeCount += 1;
    };

    const eps = 2.6;
    const seenEdge = new Set<string>();
    const provs = this.world.provinces;

    // 1. REAL SHARED HEX EDGES ONLY where prov.countryId !== neighbor.countryId.
    // Unmatched edges of unclipped Voronoi polygons extend to the giant rectangular bounding box
    // [minX-pad, minY-pad, maxX+pad, maxY+pad] and MUST NEVER be drawn!
    for (let i = 0; i < provs.length; i++) {
      const prov = provs[i];
      if (!prov || !this.dirtyBorderCountryIds.has(prov.countryId)) continue;
      const poly = prov.polygon;
      if (poly.length < 3) continue;

      let minPx = Infinity,
        maxPx = -Infinity,
        minPy = Infinity,
        maxPy = -Infinity;
      for (let k = 0; k < poly.length; k++) {
        const px = poly[k][0];
        const py = poly[k][1];
        if (px < minPx) minPx = px;
        if (px > maxPx) maxPx = px;
        if (py < minPy) minPy = py;
        if (py > maxPy) maxPy = py;
      }
      const maxEdgeLen = Math.max(18, Math.min(48, Math.hypot(maxPx - minPx, maxPy - minPy) * 0.85));
      const adjIds = this.worldAdj.get(prov.id) ?? [];

      for (let a = 0; a < poly.length; a++) {
        const p0 = poly[a];
        const p1 = poly[(a + 1) % poly.length];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (len < 0.7 || len > maxEdgeLen) continue;

        for (let nIdx = 0; nIdx < adjIds.length; nIdx++) {
          const np = provs[adjIds[nIdx]];
          // Strictly skip same-owner neighbors and missing neighbors (no rectangles, no internal lines!)
          if (!np || np.countryId === prov.countryId || np.polygon.length < 3) continue;
          const nPoly = np.polygon;
          let matched = false;
          for (let b = 0; b < nPoly.length; b++) {
            const q0 = nPoly[b];
            const q1 = nPoly[(b + 1) % nPoly.length];
            const sameDir =
              Math.hypot(p0[0] - q0[0], p0[1] - q0[1]) <= eps &&
              Math.hypot(p1[0] - q1[0], p1[1] - q1[1]) <= eps;
            const revDir =
              Math.hypot(p0[0] - q1[0], p0[1] - q1[1]) <= eps &&
              Math.hypot(p1[0] - q0[0], p1[1] - q0[1]) <= eps;
            if (sameDir || revDir) {
              matched = true;
              break;
            }
          }
          if (!matched) continue;

          const kA = `${Math.round(p0[0])},${Math.round(p0[1])}`;
          const kB = `${Math.round(p1[0])},${Math.round(p1[1])}`;
          const key = kA < kB ? `${kA}|${kB}` : `${kB}|${kA}`;
          if (seenEdge.has(key)) break;
          seenEdge.add(key);

          addEdge(p0[0], p0[1], p1[0], p1[1], prov.countryId, np.countryId);
          break;
        }
      }
    }

    // 2. Real geographic coastline/outer rings from world-atlas polygons (NEVER Voronoi clip boxes!)
    // Compute bbox of captured hexes so findProvinceAtWorldXY is ONLY queried near captured areas.
    let capMinX = Infinity,
      capMaxX = -Infinity,
      capMinY = Infinity,
      capMaxY = -Infinity;
    let hasCaptures = false;
    for (const pid of this.capturedProvinceIds) {
      const p = provs[pid];
      if (!p) continue;
      hasCaptures = true;
      const poly = p.polygon;
      for (let k = 0; k < poly.length; k++) {
        const px = poly[k][0];
        const py = poly[k][1];
        if (px < capMinX) capMinX = px;
        if (px > capMaxX) capMaxX = px;
        if (py < capMinY) capMinY = py;
        if (py > capMaxY) capMaxY = py;
      }
    }
    capMinX -= 8;
    capMaxX += 8;
    capMinY -= 8;
    capMaxY += 8;

    for (const cid of this.dirtyBorderCountryIds) {
      const c = this.world.countryById.get(cid);
      if (!c || c.polygons.length === 0) continue;
      const isVanished = c.provinceCount <= 0;
      for (let pIdx = 0; pIdx < c.polygons.length; pIdx++) {
        const rings = c.polygons[pIdx].rings;
        for (let rIdx = 0; rIdx < rings.length; rIdx++) {
          const ring = rings[rIdx];
          for (let k = 0; k < ring.length - 1; k++) {
            const a = ring[k];
            const b = ring[k + 1];
            const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (segLen < 0.5 || segLen > 60) continue;

            const mx = (a[0] + b[0]) * 0.5;
            const my = (a[1] + b[1]) * 0.5;
            let liveOwner = cid;
            let erasedByMerge = false;

            if (
              isVanished ||
              (hasCaptures &&
                mx >= capMinX &&
                mx <= capMaxX &&
                my >= capMinY &&
                my <= capMaxY)
            ) {
              // Normal offset ±2.2px perpendicular to geographic edge
              const nx = (-(b[1] - a[1]) / segLen) * 2.2;
              const ny = ((b[0] - a[0]) / segLen) * 2.2;
              const c1 = findProvinceAtWorldXY(this.world, mx + nx, my + ny);
              const c2 = findProvinceAtWorldXY(this.world, mx - nx, my - ny);
              // Vanished countries NEVER draw old borders over water-to-water or merged land-to-land seams!
              if (isVanished && !c1 && !c2) {
                erasedByMerge = true;
              } else if (c1 && c2 && c1.province.countryId === c2.province.countryId) {
                erasedByMerge = true;
              } else if (c1 && !c2) {
                liveOwner = c1.province.countryId;
              } else if (c2 && !c1) {
                liveOwner = c2.province.countryId;
              } else if (isVanished && c1 && c2) {
                // Both sides are land owned by different live countries — hex-edge loop already draws it!
                erasedByMerge = true;
              } else if (c1) {
                liveOwner = c1.province.countryId;
              } else if (c2) {
                liveOwner = c2.province.countryId;
              }
            }
            if (erasedByMerge) continue;

            const kA = `${Math.round(a[0])},${Math.round(a[1])}`;
            const kB = `${Math.round(b[0])},${Math.round(b[1])}`;
            const key = kA < kB ? `${kA}|${kB}` : `${kB}|${kA}`;
            if (seenEdge.has(key)) continue;
            seenEdge.add(key);

            addEdge(a[0], a[1], b[0], b[1], liveOwner, null);
          }
        }
      }
    }

    if (edgeCount > 0) {
      this.cachedDynamicBorderPath = allPath;
      this.cachedDynamicEdgesByOwner = byOwner;
    }
  }

  public setNavalSquadrons(squadrons: NavalSquadron[]) {
    this.navalSquadrons = squadrons;
    this.requestDraw();
  }

  public setSelectedSquadronId(id: string | null) {
    if (this.selectedSquadronId === id) return;
    this.selectedSquadronId = id;
    this.requestDraw();
  }

  public setBombardRangeProvinceIds(ids: Set<number>) {
    this.bombardRangeProvinceIds = ids;
    this.requestDraw();
  }

  public setBuiltPortProvinceIds(ids: Set<number>) {
    this.builtPortProvinceIds = ids;
    this.requestDraw();
  }

  public setCutOffCityProvinceIds(ids: Set<number>) {
    this.cutOffCityProvinceIds = ids;
    this.requestDraw();
  }

  public setDroneGroups(groups: DroneGroup[]) {
    this.droneGroups = groups;
    this.requestDraw();
  }

  public setAirSquadrons(squadrons: AirSquadronGroup[]) {
    this.airSquadrons = squadrons;
    this.requestDraw();
  }

  public setTileProjects(projects: Record<string, TileProjectState>) {
    this.tileProjects = projects;
    this.requestDraw();
  }

  public setSelectedDroneGroupId(id: string | null) {
    if (this.selectedDroneGroupId === id) return;
    this.selectedDroneGroupId = id;
    this.requestDraw();
  }

  public setDroneRangeOverlay(
    overlay: {
      x: number;
      y: number;
      radiusPx: number;
      targetProvinceId: number | null;
      regionProvinceIds?: number[];
    } | null
  ) {
    this.droneRangeOverlay = overlay;
    this.requestDraw();
  }

  public setSelectedDivisionId(id: string | null) {
    if (this.selectedDivisionId === id) return;
    this.selectedDivisionId = id;
    this.requestDraw();
  }

  public flyToCountry(countryId: string, notify = true) {
    const country = this.world.countryById.get(countryId);
    if (!country) return;

    // For countries spanning the antimeridian (e.g. Russia), center on largest mainland polygon;
    // dynamic Free States may have polygons: [] so fall back to bounding box.
    const largest =
      country.polygons.length > 0
        ? [...country.polygons].sort((a, b) => b.area - a.area)[0]
        : null;
    const boxMinX = largest ? largest.minX : country.minX;
    const boxMaxX = largest ? largest.maxX : country.maxX;
    const boxMinY = largest ? largest.minY : country.minY;
    const boxMaxY = largest ? largest.maxY : country.maxY;
    const spanX = Math.max(6, boxMaxX - boxMinX);
    const spanY = Math.max(6, boxMaxY - boxMinY);
    const targetX = (boxMinX + boxMaxX) * 0.5;
    const targetY = (boxMinY + boxMaxY) * 0.5;

    const zoomX = (this.width * 0.52) / spanX;
    const zoomY = (this.height * 0.52) / spanY;
    const fitZoom = Math.min(zoomX, zoomY);
    const clampedZoom = Math.max(0.75, Math.min(10.5, fitZoom));

    if (notify) {
      this.selectedCountry = country;
      const capProv = country.provinces.find((p) => p.id === country.capitalProvinceId) ?? country.provinces[0] ?? null;
      this.selectedProvince = capProv;
      const capCity = capProv ? this.cityByProvinceId.get(capProv.id) ?? null : null;
      this.callbacks.onSelectProvince(country, capProv, capCity);
    }

    this.goal = { x: targetX, y: targetY, zoom: clampedZoom };
    this.requestDraw();
  }

  private screenToWorld(sx: number, sy: number): [number, number] {
    const wx = (sx - this.width * 0.5) / this.zoom + this.camX;
    const wy = (sy - this.height * 0.5) / this.zoom + this.camY;
    return [wx, wy];
  }

  private clampCamera() {
    const padX = this.world.mapWidth * 0.08;
    const padY = this.world.mapHeight * 0.14;
    this.camX = Math.max(-padX, Math.min(this.world.mapWidth + padX, this.camX));
    this.camY = Math.max(-padY, Math.min(this.world.mapHeight + padY, this.camY));
  }

  private handleResize = () => {
    if (this.disposed) return;
    this.width = Math.max(1, this.container.clientWidth);
    this.height = Math.max(1, this.container.clientHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.requestDraw();
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    this.goal = null;
    this.isDragging = true;
    this.dragMoved = false;
    this.dragStart = { x: e.clientX, y: e.clientY, camX: this.camX, camY: this.camY };
    this.canvas.setPointerCapture(e.pointerId);
    this.canvas.style.cursor = 'grabbing';
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (this.isDragging) {
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      if (dx * dx + dy * dy > 25) this.dragMoved = true;
      this.camX = this.dragStart.camX - dx / this.zoom;
      this.camY = this.dragStart.camY - dy / this.zoom;
      this.clampCamera();
      this.requestDraw();
      return;
    }

    const [wx, wy] = this.screenToWorld(sx, sy);
    const hit = findProvinceAtWorldXY(this.world, wx, wy);
    const prevId = this.hoveredProvince?.id ?? null;
    const nextId = hit?.province.id ?? null;
    if (prevId !== nextId) {
      this.hoveredCountry = hit?.country ?? null;
      this.hoveredProvince = hit?.province ?? null;
      this.canvas.style.cursor = hit ? 'pointer' : 'grab';
      const city = hit ? this.cityByProvinceId.get(hit.province.id) ?? null : null;
      this.callbacks.onHoverProvince(this.hoveredCountry, this.hoveredProvince, city);
      this.requestDraw();
    }
  };

  private worldToScreen(wx: number, wy: number): [number, number] {
    return [
      (wx - this.camX) * this.zoom + this.width * 0.5,
      (wy - this.camY) * this.zoom + this.height * 0.5,
    ];
  }

  private findDivisionAtScreenXY(sx: number, sy: number): DivisionUnit | null {
    if (this.zoom < 0.36 || this.divisions.length === 0) return null;
    const hitRadius = 26;
    const hitR2 = hitRadius * hitRadius;
    const scale = Math.max(0.72, Math.min(1.22, 0.72 + (this.zoom - 0.8) * 0.14));
    let best: DivisionUnit | null = null;
    let bestD2 = hitR2;

    // Detect provinces containing multiple unit classes for accurate offset hit-testing
    const typesByProv = new Map<string, number>();
    for (let i = 0; i < this.divisions.length; i++) {
      const d = this.divisions[i];
      if (d.path.length > 0) continue;
      const k = `${d.countryId}:${d.provinceId}`;
      const mask = typesByProv.get(k) ?? 0;
      const bit = d.type === 'tank' ? 4 : d.type === 'antitank' ? 2 : 1;
      typesByProv.set(k, mask | bit);
    }

    for (let i = 0; i < this.divisions.length; i++) {
      const div = this.divisions[i];
      if (this.activePlayerCountryId && div.countryId !== this.activePlayerCountryId) continue;
      const [baseX, baseY] = this.worldToScreen(div.x, div.y);
      const mask = div.path.length === 0 ? typesByProv.get(`${div.countryId}:${div.provinceId}`) ?? 0 : 0;
      const ox =
        mask === 0 || mask === 1 || mask === 2 || mask === 4
          ? 0
          : (div.type === 'tank' ? 16 : div.type === 'antitank' ? 0 : -16) * scale;
      const vx = sx - (baseX + ox);
      const vy = sy - (baseY - 10 * scale);
      const d2 = vx * vx + vy * vy;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = div;
      }
    }
    return best;
  }

  private findSquadronAtScreenXY(sx: number, sy: number): NavalSquadron | null {
    if (this.navalSquadrons.length === 0) return null;
    const scale = Math.max(0.7, Math.min(1.25, 0.72 + (this.zoom - 0.8) * 0.14));
    const hitRadius = 24 * scale;
    let best: NavalSquadron | null = null;
    let bestD2 = hitRadius * hitRadius;
    for (let i = 0; i < this.navalSquadrons.length; i++) {
      const sq = this.navalSquadrons[i];
      const [bx, by] = this.worldToScreen(sq.wx, sq.wy);
      const d2 = (sx - bx) ** 2 + (sy - by) ** 2;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = sq;
      }
    }
    return best;
  }

  private findDroneGroupAtScreenXY(sx: number, sy: number): DroneGroup | null {
    if (this.zoom < 0.34 || this.droneGroups.length === 0) return null;
    const scale = Math.max(0.7, Math.min(1.22, 0.72 + (this.zoom - 0.8) * 0.14));
    const hitRadius = 26 * scale;
    let best: DroneGroup | null = null;
    let bestD2 = hitRadius * hitRadius;
    for (let i = 0; i < this.droneGroups.length; i++) {
      const g = this.droneGroups[i];
      const [gx, gy] = this.worldToScreen(g.x, g.y);
      const cy = gy - 10 * scale;
      const d2 = (sx - gx) ** 2 + (sy - cy) ** 2;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = g;
      }
    }
    return best;
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const [wx, wy] = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const hit = findProvinceAtWorldXY(this.world, wx, wy);

    if (this.selectedSquadronId && this.activePlayerCountryId) {
      if (!hit) {
        this.callbacks.onOrderMoveSquadron?.(this.selectedSquadronId, wx, wy);
      } else {
        const ownerId = hit.province.countryId || hit.province.owner || hit.country.id;
        const isOwnHex =
          ownerId === this.activePlayerCountryId ||
          hit.province.owner === this.activePlayerCountryId;
        if (isOwnHex && this.isCityProvincePort(hit.province.id)) {
          this.callbacks.onOrderDockSquadron?.(this.selectedSquadronId, hit.province.id);
        } else if (this.bombardRangeProvinceIds.has(hit.province.id)) {
          this.callbacks.onBombardProvince?.(this.selectedSquadronId, hit.province.id);
        }
      }
      return;
    }

    if (!this.selectedDivisionId || !this.activePlayerCountryId || !hit) return;
    const ownerId = hit.province.countryId || hit.province.owner || hit.country.id;
    const altOwnerId = hit.province.owner || ownerId;
    const isOwnHex =
      ownerId === this.activePlayerCountryId || altOwnerId === this.activePlayerCountryId;
    const isEnemyHex = this.warEnemyIds.has(ownerId) || this.warEnemyIds.has(altOwnerId);
    const isAlliedHex =
      this.alliedCountryIds.has(ownerId) || this.alliedCountryIds.has(altOwnerId);

    // RMB immediately orders move/attack to own hex, war-enemy hex, OR military ally hex!
    if (isOwnHex || isEnemyHex || isAlliedHex) {
      this.callbacks.onOrderMoveDivision?.(this.selectedDivisionId, hit.province.id);
      this.requestDraw();
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.button !== 0 || !this.isDragging) return;
    this.isDragging = false;
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }
    this.canvas.style.cursor = this.hoveredProvince ? 'pointer' : 'grab';

    if (!this.dragMoved) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      // 1a. Check if player clicked any naval squadron on water (all nations visible & selectable to inspect!)
      if (!this.droneRangeOverlay) {
        const hitDrone = this.findDroneGroupAtScreenXY(sx, sy);
        if (hitDrone) {
          this.selectedDroneGroupId = hitDrone.id;
          this.selectedDivisionId = null;
          this.selectedSquadronId = null;
          this.bombardRangeProvinceIds.clear();
          this.selectedProvince = null;
          this.selectedCountry = null;
          this.callbacks.onSelectDivision?.(null);
          this.callbacks.onSelectSquadron?.(null);
          this.callbacks.onSelectDroneGroup?.(hitDrone);
          this.requestDraw();
          return;
        }
      }

      const hitSquad = this.findSquadronAtScreenXY(sx, sy);
      if (hitSquad) {
        this.selectedSquadronId = hitSquad.id;
        this.selectedDivisionId = null;
        this.selectedDroneGroupId = null;
        this.selectedProvince = null;
        this.selectedCountry = null;
        this.callbacks.onSelectDivision?.(null);
        this.callbacks.onSelectDroneGroup?.(null);
        this.callbacks.onSelectSquadron?.(hitSquad);
        this.requestDraw();
        return;
      }

      // 1b. Check if player clicked one of their own 2.5D divisions
      const hitDiv = this.findDivisionAtScreenXY(sx, sy);
      if (hitDiv) {
        this.selectedDivisionId = hitDiv.id;
        this.selectedSquadronId = null;
        this.selectedDroneGroupId = null;
        this.bombardRangeProvinceIds.clear();
        this.selectedProvince = null;
        this.selectedCountry = null;
        this.callbacks.onSelectSquadron?.(null);
        this.callbacks.onSelectDroneGroup?.(null);
        this.callbacks.onSelectDivision?.(hitDiv);
        this.requestDraw();
        return;
      }

      const [wx, wy] = this.screenToWorld(sx, sy);
      const hit = findProvinceAtWorldXY(this.world, wx, wy);

      // 1b-drone. When in Drone Launcher targeting mode, clicks inside the red radius ring pick target province
      if (this.droneRangeOverlay && hit) {
        const dx = hit.province.seedX - this.droneRangeOverlay.x;
        const dy = hit.province.seedY - this.droneRangeOverlay.y;
        if (Math.hypot(dx, dy) <= this.droneRangeOverlay.radiusPx) {
          this.droneRangeOverlay = {
            ...this.droneRangeOverlay,
            targetProvinceId: hit.province.id,
          };
          this.callbacks.onSelectDroneTargetProvince?.(hit.province.id);
          this.requestDraw();
          return;
        }
      }

      // 1c-dock. If a player naval squadron is selected & player clicks an OWN port city -> sail to DOCK!
      if (this.selectedSquadronId && hit && this.activePlayerCountryId) {
        const selSq = this.navalSquadrons.find((s) => s.id === this.selectedSquadronId);
        const ownerId = hit.province.countryId || hit.province.owner || hit.country.id;
        const isOwnHex =
          ownerId === this.activePlayerCountryId ||
          hit.province.owner === this.activePlayerCountryId;
        if (
          selSq &&
          selSq.countryId === this.activePlayerCountryId &&
          isOwnHex &&
          this.isCityProvincePort(hit.province.id)
        ) {
          this.callbacks.onOrderDockSquadron?.(this.selectedSquadronId, hit.province.id);
          this.requestDraw();
          return;
        }
      }

      // 1c. If a player Battleship squadron is selected & player clicks a highlighted enemy land hex -> SHORE BOMBARDMENT!
      if (
        this.selectedSquadronId &&
        hit &&
        this.bombardRangeProvinceIds.has(hit.province.id)
      ) {
        this.callbacks.onBombardProvince?.(this.selectedSquadronId, hit.province.id);
        this.requestDraw();
        return;
      }

      // 1d. If a player naval squadron is selected & player clicks blue water -> WATER-ONLY MOVE!
      if (this.selectedSquadronId && !hit && this.activePlayerCountryId) {
        const selSq = this.navalSquadrons.find((s) => s.id === this.selectedSquadronId);
        if (selSq && selSq.countryId === this.activePlayerCountryId) {
          this.callbacks.onOrderMoveSquadron?.(this.selectedSquadronId, wx, wy);
          this.requestDraw();
          return;
        }
        // Clicked empty water with foreign squadron selected -> clear selection
        this.selectedSquadronId = null;
        this.bombardRangeProvinceIds.clear();
        this.callbacks.onSelectSquadron?.(null);
        this.requestDraw();
        return;
      }

      // Exact LMB click priority:
      // 1. Own division click -> select it (handled above in 1b).
      // 2. If own division IS already selected & clicking own hex OR war-enemy hex -> order move / attack!
      if (hit) {
        const ownerId = hit.province.countryId || hit.province.owner || hit.country.id;
        const isOwnHex =
          !!this.activePlayerCountryId &&
          (ownerId === this.activePlayerCountryId ||
            hit.province.owner === this.activePlayerCountryId);
        const isAtWar = !isOwnHex && this.warEnemyIds.has(ownerId);

        if (this.selectedDivisionId && this.activePlayerCountryId && (isOwnHex || isAtWar)) {
          const selectedDiv = this.divisions.find((d) => d.id === this.selectedDivisionId);
          if (selectedDiv && selectedDiv.provinceId !== hit.province.id) {
            this.callbacks.onOrderMoveDivision?.(this.selectedDivisionId, hit.province.id);
            this.requestDraw();
            return;
          }
        }

        // 3. Clicking any foreign country NOT at war (or any foreign country without a selected division):
        // deselect division & squadron immediately, then open Diplomacy for the live owner!
        this.selectedDivisionId = null;
        this.selectedSquadronId = null;
        this.bombardRangeProvinceIds.clear();
        this.callbacks.onSelectDivision?.(null);
        this.callbacks.onSelectSquadron?.(null);

        const resolvedOwnerId = isOwnHex ? this.activePlayerCountryId! : ownerId;
        const liveCountry = this.world.countryById.get(resolvedOwnerId) ?? hit.country;
        this.selectedCountry = liveCountry;
        this.selectedProvince = hit.province;
        const city = this.cityByProvinceId.get(hit.province.id) ?? null;
        this.callbacks.onSelectProvince(liveCountry, hit.province, city);
        this.requestDraw();
        return;
      }

      // Clicked empty water with nothing selected -> clear selections
      this.selectedDivisionId = null;
      this.selectedSquadronId = null;
      this.bombardRangeProvinceIds.clear();
      this.selectedCountry = null;
      this.selectedProvince = null;
      this.callbacks.onSelectDivision?.(null);
      this.callbacks.onSelectSquadron?.(null);
      this.callbacks.onSelectProvince(null, null, null);
      this.requestDraw();
    }
  };

  private handlePointerLeave = () => {
    if (!this.isDragging && this.hoveredProvince) {
      this.hoveredProvince = null;
      this.hoveredCountry = null;
      this.callbacks.onHoverProvince(null, null, null);
      this.requestDraw();
    }
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.goal = null;
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const [beforeX, beforeY] = this.screenToWorld(sx, sy);

    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    this.zoom = Math.max(0.25, Math.min(16, this.zoom * factor));

    // Keep cursor anchored on the same map location during zoom
    this.camX = beforeX - (sx - this.width * 0.5) / this.zoom;
    this.camY = beforeY - (sy - this.height * 0.5) / this.zoom;
    this.clampCamera();
    this.requestDraw();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (this.selectedSquadronId) {
        const sq = this.navalSquadrons.find((s) => s.id === this.selectedSquadronId);
        if (sq) {
          this.callbacks.onInspectSquadron?.(sq);
          return;
        }
      }
    }
    if (
      e.code === 'KeyW' ||
      e.code === 'KeyA' ||
      e.code === 'KeyS' ||
      e.code === 'KeyD' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      this.keysPressed.add(e.code);
      this.goal = null;
      this.requestDraw();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  private bindEvents() {
    this.canvas.style.cursor = 'grab';
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
  }

  private requestDraw() {
    if (this.disposed || this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      if (this.disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;

      let keepAnimating = false;

      // Smooth keyboard pan
      let ix = 0;
      let iy = 0;
      if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) ix -= 1;
      if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) ix += 1;
      if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) iy -= 1;
      if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) iy += 1;
      if (ix !== 0 || iy !== 0) {
        const speed = 640 / this.zoom;
        this.camX += ix * speed * dt;
        this.camY += iy * speed * dt;
        this.clampCamera();
        keepAnimating = true;
      }

      // Smooth exponential camera glide
      if (this.goal) {
        const alpha = 1 - Math.exp(-8.5 * dt);
        this.camX += (this.goal.x - this.camX) * alpha;
        this.camY += (this.goal.y - this.camY) * alpha;
        this.zoom += (this.goal.zoom - this.zoom) * alpha;
        const dist =
          Math.abs(this.goal.x - this.camX) +
          Math.abs(this.goal.y - this.camY) +
          Math.abs(this.goal.zoom - this.zoom) * 400;
        if (dist < 0.8) {
          this.camX = this.goal.x;
          this.camY = this.goal.y;
          this.zoom = this.goal.zoom;
          this.goal = null;
        } else {
          keepAnimating = true;
        }
      }

      this.animTime += dt;
      const hasActiveDivisionAnim =
        this.divisions.some((d) => d.path.length > 0 || d.id === this.selectedDivisionId);
      if (hasActiveDivisionAnim) keepAnimating = true;

      this.render();
      if (keepAnimating) this.requestDraw();
    });
  }

  private render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const z = this.zoom;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Vibrant Textured Azure-Cerulean Ocean Backdrop
    const oceanGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    oceanGrad.addColorStop(0, '#247bc0');
    oceanGrad.addColorStop(0.6, '#175d9e');
    oceanGrad.addColorStop(1, '#0e3c6b');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, w, h);

    // Apply world camera transform
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(z, z);
    ctx.translate(-this.camX, -this.camY);

    // Visible world bounds for fast frustum culling
    const viewMinX = this.camX - (w * 0.5) / z - 80;
    const viewMaxX = this.camX + (w * 0.5) / z + 80;
    const viewMinY = this.camY - (h * 0.5) / z - 80;
    const viewMaxY = this.camY + (h * 0.5) / z + 80;

    // Tile painterly ocean mottling texture across visible sea
    if (this.oceanPattern) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = this.oceanPattern;
      ctx.fillRect(viewMinX, viewMinY, viewMaxX - viewMinX, viewMaxY - viewMinY);
      ctx.restore();
    }

    // Subtle cartographic graticule lines (15° spacing)
    ctx.strokeStyle = 'rgba(215, 240, 255, 0.10)';
    ctx.lineWidth = Math.max(0.5, 1.0 / z);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const gx = (i / 24) * this.world.mapWidth;
      ctx.moveTo(gx, -400);
      ctx.lineTo(gx, this.world.mapHeight + 400);
    }
    for (let j = 0; j <= 8; j++) {
      const gy = (j / 8) * this.world.mapHeight;
      ctx.moveTo(-400, gy);
      ctx.lineTo(this.world.mapWidth + 400, gy);
    }
    ctx.stroke();

    // Collect visible permanent base land masks so EVERY land hex always renders
    // even after annexation, capitulation, or Free State creation!
    const visibleMasks = this.baseLandMasks.filter(
      (m) => !(m.maxX < viewMinX || m.minX > viewMaxX || m.maxY < viewMinY || m.minY > viewMaxY)
    );
    const visibleCountries: CountryData[] = [];
    for (let i = 0; i < this.world.countries.length; i++) {
      const c = this.world.countries[i];
      if (c.provinceCount <= 0) continue;
      if (c.maxX < viewMinX || c.minX > viewMaxX || c.maxY < viewMinY || c.minY > viewMaxY) {
        continue;
      }
      visibleCountries.push(c);
    }

    // 2.5D coastline extrusion & shallow water glow strengths
    const depthPx = (this.reliefDepth / 100) * 6.5;
    const extrudeW = depthPx / Math.max(0.45, Math.min(2.2, Math.sqrt(z)));

    // 2. Bright Turquoise Coastal Shallows Halo (just like the reference screenshot!)
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(72, 186, 232, 0.36)';
    ctx.lineWidth = Math.max(4, 18 / Math.max(0.6, z * 0.85));
    for (let i = 0; i < visibleMasks.length; i++) {
      ctx.stroke(visibleMasks[i].path2d);
    }
    ctx.restore();

    // 3. Soft Ocean Drop Shadow & Chunky 2.5D Dark Side Extrusion Wall
    if (extrudeW > 0.25) {
      // Soft dark sea shadow below extruded continent plates
      ctx.save();
      ctx.translate(extrudeW * 1.15, extrudeW * 1.45);
      ctx.fillStyle = 'rgba(5, 20, 38, 0.42)';
      for (let i = 0; i < visibleMasks.length; i++) {
        ctx.fill(visibleMasks[i].path2d, 'evenodd');
      }
      ctx.restore();

      // Solid 2.5D dark obsidian cliff extrusion layers
      const layers = 3;
      for (let l = layers; l >= 1; l--) {
        const frac = l / layers;
        ctx.save();
        ctx.translate(extrudeW * 0.55 * frac, extrudeW * 0.85 * frac);
        ctx.fillStyle = l === layers ? '#111820' : l === 2 ? '#1c2632' : '#283442';
        for (let i = 0; i < visibleMasks.length; i++) {
          ctx.fill(visibleMasks[i].path2d, 'evenodd');
        }
        ctx.restore();
      }
    }

    // 4. Permanent Land Mask Clipped + Voronoi Provinces + Painterly Grain Texture
    const shadeMap = this.colorMode === 'political' ? this.shadeCachePol : this.shadeCacheTer;
    const innerLineWidth = Math.max(0.35, 0.85 / z);
    const NEUTRAL_LAND_FALLBACK = '#7e8691';

    for (let i = 0; i < visibleMasks.length; i++) {
      const m = visibleMasks[i];
      const path = m.path2d;

      ctx.save();
      ctx.clip(path, 'evenodd');

      // Base neutral land fill guarantees NO hairline gap or blue ocean bleed on ANY land hex!
      ctx.fillStyle =
        this.colorMode === 'political'
          ? (this.world.countryById.get(m.id)?.meta.color ?? NEUTRAL_LAND_FALLBACK)
          : '#68855c';
      ctx.fillRect(m.minX - 2, m.minY - 2, m.maxX - m.minX + 4, m.maxY - m.minY + 4);

      // Draw every organic Voronoi land hex using live owner color (fallback to neutral grey, never ocean!)
      for (let p = 0; p < m.provinces.length; p++) {
        const prov = m.provinces[p];
        const poly = prov.polygon;
        if (poly.length < 3) continue;

        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let k = 1; k < poly.length; k++) {
          ctx.lineTo(poly[k][0], poly[k][1]);
        }
        ctx.closePath();
        if (this.colorMode === 'political') {
          const cached = shadeMap.get(prov.id);
          if (cached) {
            ctx.fillStyle = cached;
          } else {
            const liveOwner = this.world.countryById.get(prov.countryId);
            const rawColor = liveOwner?.meta.color ?? prov.politicalHex ?? NEUTRAL_LAND_FALLBACK;
            ctx.fillStyle = shadeHex(rawColor, prov.shade);
          }
        } else {
          ctx.fillStyle = shadeMap.get(prov.id) ?? prov.terrainHex ?? '#68855c';
        }
        ctx.fill();
      }

      // Composite mottled painterly terrain texture over the landmass
      if (this.landPattern) {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = 0.56;
        ctx.fillStyle = this.landPattern;
        ctx.fillRect(m.minX - 2, m.minY - 2, m.maxX - m.minX + 4, m.maxY - m.minY + 4);
        ctx.restore();
      }

      // Subtle translucent pale internal province borders (HOI4 style!)
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.28)';
      ctx.lineWidth = innerLineWidth;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let p = 0; p < m.provinces.length; p++) {
        const poly = m.provinces[p].polygon;
        if (poly.length < 3) continue;
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let k = 1; k < poly.length; k++) {
          ctx.lineTo(poly[k][0], poly[k][1]);
        }
        ctx.closePath();
      }
      ctx.stroke();

      // Highlight Battleship shore-bombardment range (2-3 hexes inland) strictly clipped inside coastline!
      if (this.bombardRangeProvinceIds.size > 0) {
        for (let p = 0; p < m.provinces.length; p++) {
          const prov = m.provinces[p];
          if (!this.bombardRangeProvinceIds.has(prov.id)) continue;
          const poly = prov.polygon;
          if (poly.length < 3) continue;
          ctx.beginPath();
          ctx.moveTo(poly[0][0], poly[0][1]);
          for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k][0], poly[k][1]);
          ctx.closePath();
          ctx.fillStyle = 'rgba(245, 110, 40, 0.34)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 180, 75, 0.92)';
          ctx.lineWidth = Math.max(1.2, 2.0 / z);
          ctx.stroke();
        }
      }

      // Highlight hovered / selected province strictly clipped inside real coastline!
      const isHoveredCountry =
        !!this.hoveredProvince && this.hoveredProvince.originalCountryId === m.id;
      const isSelectedCountry =
        !!this.selectedProvince && this.selectedProvince.originalCountryId === m.id;

      if (isHoveredCountry && this.hoveredProvince && this.hoveredProvince.id !== this.selectedProvince?.id) {
        const poly = this.hoveredProvince.polygon;
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k][0], poly[k][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 244, 200, 0.28)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 232, 160, 0.9)';
        ctx.lineWidth = Math.max(1.2, 2.2 / z);
        ctx.stroke();
      }

      if (isSelectedCountry && this.selectedProvince) {
        const poly = this.selectedProvince.polygon;
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k][0], poly[k][1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 224, 130, 0.36)';
        ctx.fill();
        ctx.strokeStyle = '#ffe082';
        ctx.lineWidth = Math.max(1.6, 2.8 / z);
        ctx.stroke();
      }

      ctx.restore();
    }

    // 5. Unified Dynamic National Borders & Coastline Ink Outline
    // For untouched countries, crisp original path2d is drawn.
    // For ANY country touched by capture or civil split, static path2d is SUPPRESSED so old
    // black/gold interior borders disappear and merged hexes share ONE continuous outer border!
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const borderW = Math.max(0.95, 2.1 / Math.sqrt(z * 1.1));
    ctx.strokeStyle = '#141c24';
    ctx.lineWidth = borderW;
    for (let i = 0; i < visibleCountries.length; i++) {
      const c = visibleCountries[i];
      if (this.dirtyBorderCountryIds.has(c.id)) continue;
      if (c.path2d) ctx.stroke(c.path2d);
    }

    if (this.bordersDirty) {
      this.rebuildDynamicBorderEdges();
    }

    if (this.cachedDynamicBorderPath) {
      ctx.strokeStyle = '#141c24';
      ctx.lineWidth = borderW;
      ctx.stroke(this.cachedDynamicBorderPath);
    }

    // Extra crisp gold rim around the selected or active player's country
    const goldCountry =
      (this.activePlayerCountryId ? this.world.countryById.get(this.activePlayerCountryId) : null) ??
      this.selectedCountry;
    if (goldCountry) {
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.85)';
      ctx.lineWidth = Math.max(1.4, 2.8 / Math.sqrt(z * 1.1));
      if (!this.dirtyBorderCountryIds.has(goldCountry.id)) {
        if (goldCountry.path2d) ctx.stroke(goldCountry.path2d);
      } else {
        const goldPath = this.cachedDynamicEdgesByOwner.get(goldCountry.id);
        if (goldPath) ctx.stroke(goldPath);
      }
    }

    // 6. Capital Golden Stars (★), Provincial White City Dots & Port City Pier/Anchor Icons (ALL nations!)
    // Both smoothly fade out & disappear as camera zooms/lifts out!
    const starAlpha = smoothstep(1.05, 1.55, z);
    const cityDotAlpha = smoothstep(2.1, 2.75, z);
    const portIconAlpha = smoothstep(1.15, 1.85, z);

    if (starAlpha > 0.01 || cityDotAlpha > 0.01 || portIconAlpha > 0.01) {
      for (let i = 0; i < this.cities.length; i++) {
        const city = this.cities[i];
        if (city.x < viewMinX || city.x > viewMaxX || city.y < viewMinY || city.y > viewMaxY) continue;

        const isSelected = city.provinceId !== null && city.provinceId === this.selectedProvince?.id;
        const prov = city.provinceId !== null ? this.world.provinces[city.provinceId] : undefined;
        const ownerId = prov?.countryId ?? '';
        const isOwnCity = !!this.activePlayerCountryId && ownerId === this.activePlayerCountryId;
        const isEnemyCity = !isOwnCity && !!ownerId && this.warEnemyIds.has(ownerId);
        const isPortCity =
          city.provinceId !== null
            ? this.isCityProvincePort(city.provinceId)
            : getCityInfrastructure(city).hasPort;
        const isCutOff =
          city.provinceId !== null && this.cutOffCityProvinceIds.has(city.provinceId);

        if (city.isCapital) {
          if (starAlpha > 0.01) {
            const outerR = (isSelected ? 8.0 : 6.6) / z;
            const innerR = outerR * 0.44;
            ctx.save();
            ctx.globalAlpha = starAlpha;
            drawFivePointStar(ctx, city.x, city.y, outerR, innerR);
            ctx.fillStyle = isSelected ? '#fff099' : '#f5c542';
            ctx.fill();
            ctx.strokeStyle = '#18130a';
            ctx.lineWidth = 1.4 / z;
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.restore();
          }
        } else if (cityDotAlpha > 0.01) {
          const r = 3.0 / z;
          ctx.save();
          ctx.globalAlpha = cityDotAlpha;
          // Warning halo for cut-off non-port cities (0% factory production efficiency)
          if (isCutOff && !isPortCity) {
            ctx.beginPath();
            ctx.arc(city.x, city.y, r + 3.1 / z, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
            ctx.lineWidth = 1.3 / z;
            ctx.stroke();
          }
          // Dark outer ring for contrast on any country color
          ctx.beginPath();
          ctx.arc(city.x, city.y, r + 1.2 / z, 0, Math.PI * 2);
          ctx.fillStyle = isSelected ? '#5c3c0c' : 'rgba(14, 20, 28, 0.9)';
          ctx.fill();

          // White provincial city dot
          ctx.beginPath();
          ctx.arc(city.x, city.y, r, 0, Math.PI * 2);
          ctx.fillStyle = isSelected ? '#ffe082' : isCutOff && !isPortCity ? '#fca5a5' : '#f4f7fa';
          ctx.fill();
          ctx.restore();
        }

        // Stylized pier + anchor port marker visible for ALL nations (own, enemy, neutral)
        if (isPortCity && portIconAlpha > 0.01) {
          const offsetPx = (city.isCapital ? 9.8 : 6.8) / z;
          const iconSize = (isSelected ? 6.6 : 5.6) / z;
          ctx.save();
          ctx.globalAlpha = portIconAlpha;
          drawPortCityIcon(
            ctx,
            city.x + offsetPx,
            city.y - (city.isCapital ? 3.5 : 2.6) / z,
            iconSize,
            isOwnCity,
            isEnemyCity,
            isSelected
          );
          ctx.restore();
        }
      }
    }

    // Draw Drone Launcher crimson-red range circle overlay (matching reference Image 3)
    if (this.droneRangeOverlay) {
      const ov = this.droneRangeOverlay;
      ctx.save();
      // Subtle red tint inside coverage area
      ctx.beginPath();
      ctx.arc(ov.x, ov.y, ov.radiusPx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(215, 58, 66, 0.14)';
      ctx.fill();

      // Thick translucent crimson ring border
      ctx.lineWidth = Math.max(2.6, 5.2 / z);
      ctx.strokeStyle = 'rgba(220, 68, 72, 0.72)';
      ctx.stroke();

      // Launcher center dot
      ctx.beginPath();
      ctx.arc(ov.x, ov.y, Math.max(2.5, 4.5 / z), 0, Math.PI * 2);
      ctx.fillStyle = '#ffe169';
      ctx.fill();
      ctx.lineWidth = Math.max(1.0, 1.5 / z);
      ctx.strokeStyle = '#181c20';
      ctx.stroke();

      // Highlight ~6-hex regional cluster covered by drone group inside radius
      if (ov.regionProvinceIds && ov.regionProvinceIds.length > 0) {
        for (const rId of ov.regionProvinceIds) {
          if (rId === ov.targetProvinceId) continue;
          const rProv = getProvinceById(this.world, rId);
          if (!rProv || rProv.polygon.length < 3) continue;
          ctx.beginPath();
          ctx.moveTo(rProv.polygon[0][0], rProv.polygon[0][1]);
          for (let k = 1; k < rProv.polygon.length; k++) {
            ctx.lineTo(rProv.polygon[k][0], rProv.polygon[k][1]);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(255, 224, 160, 0.22)';
          ctx.fill();
          ctx.lineWidth = Math.max(0.8, 1.4 / z);
          ctx.strokeStyle = 'rgba(255, 232, 168, 0.58)';
          ctx.stroke();
        }
      }

      // Highlight selected target center province inside radius
      if (ov.targetProvinceId !== null) {
        const targetProv = getProvinceById(this.world, ov.targetProvinceId);
        if (targetProv && targetProv.polygon.length >= 3) {
          ctx.beginPath();
          ctx.moveTo(targetProv.polygon[0][0], targetProv.polygon[0][1]);
          for (let k = 1; k < targetProv.polygon.length; k++) {
            ctx.lineTo(targetProv.polygon[k][0], targetProv.polygon[k][1]);
          }
          ctx.closePath();
          ctx.fillStyle = 'rgba(255, 224, 160, 0.40)';
          ctx.fill();
          ctx.lineWidth = Math.max(1.4, 2.5 / z);
          ctx.strokeStyle = 'rgba(255, 240, 180, 0.96)';
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Exit world transform to draw razor-sharp screen-space markers & labels
    ctx.restore();

    // 7. Crisp Country Labels & Major City Labels
    this.renderLabels(ctx, visibleCountries);

    // 8. 2.5D Relief Division Models, Tile Fortifications/Drone Buildings, Naval Squadrons, Drone Groups & HOI4 March Arrows
    this.renderTileStructures(ctx);
    this.renderNavalSquadrons(ctx);
    this.renderDivisions(ctx);
    this.renderDroneGroups(ctx);
    this.renderAirSquadrons(ctx);
    this.renderMissileStrikes(ctx);

    ctx.restore();
  }

  private renderMissileStrikes(ctx: CanvasRenderingContext2D) {
    if (this.activeMissileStrikes.length === 0) return;
    const now = performance.now();
    const alive: typeof this.activeMissileStrikes = [];
    for (const st of this.activeMissileStrikes) {
      const t = (now - st.startedAt) / st.durationMs;
      if (t >= 1) continue;
      alive.push(st);

      const [fx, fy] = this.worldToScreen(st.fromX, st.fromY);
      const [tx, ty] = this.worldToScreen(st.toX, st.toY);
      const dist = Math.hypot(tx - fx, ty - fy);
      const arcLift = Math.min(180, Math.max(40, dist * 0.38));
      const midX = (fx + tx) * 0.5;
      const midY = (fy + ty) * 0.5 - arcLift;

      // Flight phase: 0..0.55, impact blast phase: 0.50..1.0
      const flightT = Math.min(1, t / 0.55);
      const q = 1 - flightT;
      const mx = q * q * fx + 2 * q * flightT * midX + flightT * flightT * tx;
      const my = q * q * fy + 2 * q * flightT * midY + flightT * flightT * ty;

      ctx.save();
      // Dashed ballistic arc trail
      const trailAlpha = t < 0.55 ? 0.85 : Math.max(0, (1 - t) * 1.4);
      ctx.strokeStyle = `rgba(255, 110, 75, ${trailAlpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(1.8, 1.8 + st.tier * 0.6);
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(midX, midY, mx, my);
      ctx.stroke();
      ctx.setLineDash([]);

      // Bright missile warhead dot during flight
      if (t < 0.56) {
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(mx, my, 4 + st.tier, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Impact shockwave & flash at target hex
      if (t >= 0.48) {
        const bt = Math.min(1, (t - 0.48) / 0.52);
        const blastR = (14 + st.tier * 9) * (0.35 + bt * 1.65);
        const blastAlpha = Math.max(0, 1 - bt);
        ctx.fillStyle = `rgba(255, 165, 60, ${(blastAlpha * 0.55).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(tx, ty, blastR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(239, 68, 68, ${(blastAlpha * 0.9).toFixed(2)})`;
        ctx.lineWidth = 3 * blastAlpha + 1;
        ctx.stroke();
        // Core white flash
        if (bt < 0.35) {
          ctx.fillStyle = `rgba(255, 250, 220, ${(1 - bt / 0.35).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(tx, ty, 10 + st.tier * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    this.activeMissileStrikes = alive;
    if (alive.length > 0) {
      this.requestDraw();
    }
  }

  private renderTileStructures(ctx: CanvasRenderingContext2D) {
    const entries = Object.entries(this.tileProjects);
    if (entries.length === 0) return;
    const z = this.zoom;
    const alpha = smoothstep(0.55, 1.15, z) * 0.82;
    if (alpha <= 0.03) return;
    const s = Math.max(0.72, Math.min(1.12, 0.72 + (z - 0.85) * 0.14));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    for (let i = 0; i < entries.length; i++) {
      const [tileKey, tp] = entries[i];
      if (!tp) continue;
      const bLv = tp.bunkers ?? 0;
      const wsLv = tp.droneWorkshop ?? 0;
      const lnLv = tp.droneLauncher ?? 0;
      const msLv = tp.missiles ?? 0;
      if (bLv <= 0 && wsLv <= 0 && lnLv <= 0 && msLv <= 0) continue;

      const prov = getProvinceById(this.world, Number(tileKey));
      if (!prov) continue;
      const [cx, cy] = this.worldToScreen(prov.seedX, prov.seedY);
      if (cx < -40 || cx > this.width + 40 || cy < -40 || cy > this.height + 40) continue;

      // Place multiple structures cleanly in distinct corner offsets around the hex center
      const items: Array<'bunker' | 'workshop' | 'launcher' | 'missile'> = [];
      if (bLv > 0) items.push('bunker');
      if (wsLv > 0) items.push('workshop');
      if (lnLv > 0) items.push('launcher');
      if (msLv > 0) items.push('missile');

      const offsets: Array<[number, number]> =
        items.length === 1
          ? [[10 * s, -9 * s]]
          : items.length === 2
            ? [
                [-12 * s, 9 * s],
                [12 * s, 9 * s],
              ]
            : items.length === 3
              ? [
                  [0, -13 * s],
                  [-13 * s, 9 * s],
                  [13 * s, 9 * s],
                ]
              : [
                  [-12 * s, -10 * s],
                  [12 * s, -10 * s],
                  [-12 * s, 10 * s],
                  [12 * s, 10 * s],
                ];

      for (let k = 0; k < items.length; k++) {
        const kind = items[k];
        const [ox, oy] = offsets[k];
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.scale(s, s);

        // Soft dark backdrop plate so icons stay legible over any political color
        ctx.fillStyle = 'rgba(15, 22, 30, 0.56)';
        ctx.beginPath();
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
        ctx.fill();

        if (kind === 'workshop') {
          // Minimalist industrial drone hangar/workshop
          ctx.fillStyle = '#9aa896';
          ctx.strokeStyle = '#131920';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-4.8, 3.8);
          ctx.lineTo(-4.8, -1.2);
          ctx.lineTo(0, -4.4);
          ctx.lineTo(4.8, -1.2);
          ctx.lineTo(4.8, 3.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Open hangar door
          ctx.fillStyle = '#1f262e';
          ctx.fillRect(-2.4, 0.2, 4.8, 3.5);
          // Tiny rotor accent
          ctx.strokeStyle = '#dbe7d4';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(-2.6, -2.0);
          ctx.lineTo(2.6, -2.0);
          ctx.stroke();
        } else if (kind === 'launcher') {
          // Minimalist mobile drone launcher rail / antenna
          ctx.strokeStyle = '#131920';
          ctx.lineWidth = 1.2;
          ctx.fillStyle = '#8b99a8';
          ctx.fillRect(-4.6, 1.8, 9.2, 2.2);
          ctx.strokeRect(-4.6, 1.8, 9.2, 2.2);
          // Angled launch rail
          ctx.strokeStyle = '#e5cf8e';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(-3.2, 1.8);
          ctx.lineTo(3.8, -3.6);
          ctx.stroke();
          // Antenna tip pulse dot
          ctx.fillStyle = '#f87171';
          ctx.beginPath();
          ctx.arc(3.8, -3.6, 1.25, 0, Math.PI * 2);
          ctx.fill();
        } else if (kind === 'missile') {
          // Ballistic missile silo icon with red warhead tip
          ctx.fillStyle = '#d1d5db';
          ctx.strokeStyle = '#131920';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-1.9, 4.2);
          ctx.lineTo(-1.9, -1.6);
          ctx.quadraticCurveTo(0, -5.6, 1.9, -1.6);
          ctx.lineTo(1.9, 4.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.moveTo(-1.5, -1.2);
          ctx.quadraticCurveTo(0, -4.8, 1.5, -1.2);
          ctx.closePath();
          ctx.fill();
          // Tiny tier badge
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 6px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(msLv), 4.1, 4.2);
        } else {
          // Bunkers (3 distinct fortification tiers)
          ctx.strokeStyle = '#131920';
          ctx.lineWidth = 1.05;
          if (bLv === 1) {
            // Lv.1 (+20%): simple concrete firing point
            ctx.fillStyle = '#b4bac2';
            ctx.beginPath();
            ctx.moveTo(-4.6, 3.2);
            ctx.lineTo(-3.2, -2.2);
            ctx.lineTo(3.2, -2.2);
            ctx.lineTo(4.6, 3.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#14191f';
            ctx.fillRect(-2.4, -0.4, 4.8, 1.6);
          } else if (bLv === 2) {
            // Lv.2 (+40%): reinforced pillbox with side bastions
            ctx.fillStyle = '#c4cbd4';
            ctx.beginPath();
            ctx.moveTo(-5.8, 3.5);
            ctx.lineTo(-4.6, -1.5);
            ctx.lineTo(-2.8, -3.4);
            ctx.lineTo(2.8, -3.4);
            ctx.lineTo(4.6, -1.5);
            ctx.lineTo(5.8, 3.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#14191f';
            ctx.fillRect(-3.4, -0.7, 6.8, 1.7);
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(-2.8, -2.5);
            ctx.lineTo(2.8, -2.5);
            ctx.stroke();
          } else {
            // Lv.3 (+65%): deep underground defensive line complex
            ctx.fillStyle = '#d3dae3';
            ctx.beginPath();
            ctx.moveTo(-6.2, 3.8);
            ctx.lineTo(-5.2, -1.2);
            ctx.lineTo(-3.4, -4.0);
            ctx.lineTo(3.4, -4.0);
            ctx.lineTo(5.2, -1.2);
            ctx.lineTo(6.2, 3.8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#14191f';
            ctx.fillRect(-3.9, -0.8, 7.8, 1.6);
            ctx.fillRect(-2.5, 1.5, 5.0, 1.4);
            // Gold fortification crest for maximum Lv.3 bunker
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(-3.6, -3.0);
            ctx.lineTo(3.6, -3.0);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private renderDroneGroups(ctx: CanvasRenderingContext2D) {
    if (this.droneGroups.length === 0) return;
    const z = this.zoom;
    const alpha = smoothstep(0.28, 0.62, z);
    if (alpha <= 0.02) return;
    const scale = Math.max(0.68, Math.min(1.22, 0.72 + (z - 0.8) * 0.14));

    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < this.droneGroups.length; i++) {
      const g = this.droneGroups[i];
      const [sx, sy] = this.worldToScreen(g.x, g.y);
      if (sx < -60 || sx > this.width + 60 || sy < -60 || sy > this.height + 60) continue;
      drawDroneGroupOnCanvas(
        ctx,
        g,
        sx,
        sy,
        scale,
        this.animTime,
        g.id === this.selectedDroneGroupId
      );
    }
    ctx.restore();
  }

  private renderAirSquadrons(ctx: CanvasRenderingContext2D) {
    if (this.airSquadrons.length === 0) return;
    const z = this.zoom;
    const alpha = smoothstep(0.28, 0.62, z);
    if (alpha <= 0.02) return;
    const scale = Math.max(0.68, Math.min(1.2, 0.72 + (z - 0.8) * 0.14));

    ctx.save();
    ctx.globalAlpha = alpha;
    for (let i = 0; i < this.airSquadrons.length; i++) {
      const sq = this.airSquadrons[i];
      if (sq.count <= 0) continue;
      const [sx, sy] = this.worldToScreen(sq.x, sq.y);
      if (sx < -60 || sx > this.width + 60 || sy < -60 || sy > this.height + 60) continue;
      const bob = Math.sin(this.animTime * 2.4 + i * 1.3) * 2.4 * scale;
      const py = sy - 10 * scale + bob;

      // Subtle circling shadow ring
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, sy + 2 * scale, 13 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fillStyle = sq.inCombat ? 'rgba(220, 68, 68, 0.35)' : 'rgba(20, 26, 36, 0.35)';
      ctx.fill();

      // Aircraft icon badge
      ctx.translate(sx, py);
      ctx.beginPath();
      ctx.moveTo(0, -8 * scale);
      ctx.lineTo(3 * scale, -1 * scale);
      ctx.lineTo(10 * scale, 2 * scale);
      ctx.lineTo(10 * scale, 4.5 * scale);
      ctx.lineTo(3 * scale, 3 * scale);
      ctx.lineTo(2 * scale, 7 * scale);
      ctx.lineTo(5 * scale, 8.5 * scale);
      ctx.lineTo(-5 * scale, 8.5 * scale);
      ctx.lineTo(-2 * scale, 7 * scale);
      ctx.lineTo(-3 * scale, 3 * scale);
      ctx.lineTo(-10 * scale, 4.5 * scale);
      ctx.lineTo(-10 * scale, 2 * scale);
      ctx.lineTo(-3 * scale, -1 * scale);
      ctx.closePath();
      ctx.fillStyle =
        sq.aircraftClass === 'fighter'
          ? '#a8dcff'
          : sq.aircraftClass === 'cas'
            ? '#ffd380'
            : '#f8a5a5';
      ctx.strokeStyle = '#141920';
      ctx.lineWidth = Math.max(1.1, 1.5 * scale);
      ctx.fill();
      ctx.stroke();

      // Count pill (NO HP shown!)
      const badgeText = `${sq.count}`;
      ctx.font = `700 ${Math.round(9.5 * scale)}px "IBM Plex Mono", monospace`;
      const tw = ctx.measureText(badgeText).width;
      const bw = Math.max(15 * scale, tw + 7 * scale);
      const bh = 12.5 * scale;
      ctx.fillStyle = sq.skyBlocked ? '#7f1d1d' : '#1b2430';
      ctx.strokeStyle = sq.countryColor || '#ffe066';
      ctx.lineWidth = Math.max(1, 1.2 * scale);
      ctx.beginPath();
      ctx.roundRect(4 * scale, -11 * scale, bw, bh, 4 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, 4 * scale + bw / 2, -11 * scale + bh / 2);
      ctx.restore();
    }
    ctx.restore();
  }

  private renderNavalSquadrons(ctx: CanvasRenderingContext2D) {
    if (this.navalSquadrons.length === 0) return;
    const z = this.zoom;
    const alpha = smoothstep(0.28, 0.65, z);
    if (alpha <= 0.02) return;
    const scale = Math.max(0.68, Math.min(1.2, 0.7 + (z - 0.8) * 0.13));

    ctx.save();
    ctx.globalAlpha = alpha;

    // Draw smooth dashed cyan sea routes for squadrons navigating open water
    for (let i = 0; i < this.navalSquadrons.length; i++) {
      const sq = this.navalSquadrons[i];
      if (!sq.waypoints || sq.waypoints.length === 0) continue;
      const isSelected = sq.id === this.selectedSquadronId;
      ctx.save();
      ctx.beginPath();
      const [sx0, sy0] = this.worldToScreen(sq.wx, sq.wy);
      ctx.moveTo(sx0, sy0);
      for (let k = 0; k < sq.waypoints.length; k++) {
        const [px, py] = this.worldToScreen(sq.waypoints[k].x, sq.waypoints[k].y);
        ctx.lineTo(px, py);
      }
      ctx.strokeStyle = isSelected ? 'rgba(125, 211, 252, 0.92)' : 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = (isSelected ? 2.4 : 1.5) * scale;
      ctx.setLineDash([6 * scale, 5 * scale]);
      ctx.lineDashOffset = -this.animTime * 20 * scale;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    for (let i = 0; i < this.navalSquadrons.length; i++) {
      const sq = this.navalSquadrons[i];
      if (sq.ships.length === 0) continue;
      const [sx, sy] = this.worldToScreen(sq.wx, sq.wy);
      if (sx < -60 || sy < -60 || sx > this.width + 60 || sy > this.height + 60) continue;

      const isSelected = sq.id === this.selectedSquadronId;
      const isPlayer = sq.countryId === this.activePlayerCountryId;
      const hasBB = sq.ships.some((s) => s.canShoreBombard);
      const hasDD = sq.ships.some((s) => s.navalClass === 'destroyer');
      const hasSub = sq.ships.some((s) => s.navalClass === 'submarine');

      // Subtle animated water wake ripple beneath every ship
      const ripple = 1 + Math.sin(this.animTime * 2.8 + i) * 0.09;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, sy + 5 * scale, 18 * scale * ripple, 6.5 * scale * ripple, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? 'rgba(255, 224, 130, 0.9)' : 'rgba(180, 232, 255, 0.45)';
      ctx.lineWidth = (isSelected ? 2.4 : 1.3) * scale;
      ctx.stroke();

      if (isSelected) {
        // Subtle naval engagement contact circle (triggers auto-battle when >=2 enemy ships enter)
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, NAVAL_ENGAGEMENT_RADIUS * z, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
        ctx.lineWidth = Math.max(1, 1.4 * scale);
        ctx.setLineDash([5 * scale, 5 * scale]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(sx, sy - 2 * scale, 22 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = hasBB ? 'rgba(245, 158, 11, 0.95)' : 'rgba(125, 211, 252, 0.95)';
        ctx.lineWidth = 2.2 * scale;
        ctx.setLineDash([4 * scale, 3 * scale]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw crisp 2.5D naval vessel silhouette (Battleship > Destroyer > Submarine > Transport)
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(scale * sq.facing, scale);
      ctx.lineJoin = 'round';

      // Dark hull shadow
      ctx.fillStyle = 'rgba(6, 18, 34, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 5.5, 15.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main armored hull
      ctx.fillStyle = isPlayer ? '#dce8f5' : '#94a3b8';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (hasBB) {
        ctx.moveTo(-16, 1);
        ctx.lineTo(-13, 5);
        ctx.lineTo(13, 5);
        ctx.lineTo(17, -1);
        ctx.lineTo(11, -1);
        ctx.lineTo(9, -5);
        ctx.lineTo(-9, -5);
        ctx.lineTo(-12, -1);
      } else if (hasDD) {
        ctx.moveTo(-13, 1);
        ctx.lineTo(-10, 4.5);
        ctx.lineTo(11, 4.5);
        ctx.lineTo(14.5, 0);
        ctx.lineTo(8, -2);
        ctx.lineTo(-9, -2);
      } else if (hasSub) {
        ctx.moveTo(-12, 3);
        ctx.quadraticCurveTo(0, -1, 12, 3);
        ctx.quadraticCurveTo(0, 6, -12, 3);
      } else {
        ctx.moveTo(-12, 0.5);
        ctx.lineTo(-10, 4.5);
        ctx.lineTo(10, 4.5);
        ctx.lineTo(12.5, 0.5);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Superstructure / turret / conning tower
      ctx.fillStyle = sq.countryColor;
      ctx.beginPath();
      if (hasBB) {
        ctx.rect(-5, -10.5, 9, 6);
        ctx.fill();
        ctx.stroke();
        // Heavy turret barrels pointing forward
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(4, -7.5);
        ctx.lineTo(13.5, -8.5);
        ctx.stroke();
      } else if (hasDD) {
        ctx.rect(-4, -7.5, 7, 5.5);
        ctx.fill();
        ctx.stroke();
      } else if (hasSub) {
        ctx.rect(-2.5, -6, 5, 6);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.rect(-6, -6.5, 11, 6);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Compact owner badge + ship count pill (`RU x5`) — plus carried division icon when embarked!
      const carriedCount = sq.embarkedDivisionIds?.length ?? 0;
      const pillText = carriedCount > 0 ? `${sq.countryCode} x${sq.ships.length} · ⚔${carriedCount}` : `${sq.countryCode} x${sq.ships.length}`;
      ctx.font = `700 ${Math.round(9.5 * scale)}px ui-monospace, SFMono-Regular, monospace`;
      const tw = ctx.measureText(pillText).width;
      const pw = tw + 8 * scale;
      const ph = 13 * scale;
      const px = sx - pw * 0.5;
      const py = sy - 23 * scale;

      ctx.fillStyle = isSelected ? '#1f2937' : 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = sq.countryColor;
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 4 * scale);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isPlayer ? '#fef08a' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillText, sx, py + ph * 0.5 + 0.5 * scale);

      ctx.restore();
    }

    ctx.restore();
  }

  private renderDivisions(ctx: CanvasRenderingContext2D) {
    if (this.divisions.length === 0) return;
    const z = this.zoom;
    const alpha = smoothstep(0.30, 0.72, z);
    if (alpha <= 0.02) return;

    const w = this.width;
    const h = this.height;
    const scale = Math.max(0.72, Math.min(1.22, 0.72 + (z - 0.8) * 0.14));

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Draw HOI4-style yellow march arrows underneath the division models
    for (let i = 0; i < this.divisions.length; i++) {
      const div = this.divisions[i];
      if (div.path.length === 0) continue;

      const pts: Array<[number, number]> = [this.worldToScreen(div.x, div.y)];
      for (let k = 0; k < div.path.length; k++) {
        const prov = this.world.provinces[div.path[k]];
        if (!prov) continue;
        pts.push(this.worldToScreen(prov.seedX, prov.seedY));
      }
      if (pts.length < 2) continue;

      const isSelected = div.id === this.selectedDivisionId;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Dark casing outline
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.strokeStyle = 'rgba(16, 20, 26, 0.92)';
      ctx.lineWidth = (isSelected ? 10 : 8) * scale;
      ctx.stroke();

      // Golden-yellow HOI4 movement shaft
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.strokeStyle = isSelected ? '#ffe066' : '#f2be22';
      ctx.lineWidth = (isSelected ? 6 : 4.5) * scale;
      ctx.stroke();

      // Subtle animated marching chevron dashes along shaft
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.setLineDash([6 * scale, 9 * scale]);
      ctx.lineDashOffset = -this.animTime * 22 * scale;
      ctx.strokeStyle = 'rgba(255, 250, 210, 0.72)';
      ctx.lineWidth = 2.0 * scale;
      ctx.stroke();
      ctx.setLineDash([]);

      // Crisp triangular arrowhead pointing into final destination province
      const pPrev = pts[pts.length - 2];
      const pEnd = pts[pts.length - 1];
      const ang = Math.atan2(pEnd[1] - pPrev[1], pEnd[0] - pPrev[0]);
      const headLen = (isSelected ? 15 : 13) * scale;
      const headW = (isSelected ? 9.5 : 8) * scale;
      const tipX = pEnd[0];
      const tipY = pEnd[1];
      const backX = tipX - Math.cos(ang) * headLen;
      const backY = tipY - Math.sin(ang) * headLen;
      const perpX = -Math.sin(ang) * headW;
      const perpY = Math.cos(ang) * headW;

      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(backX + perpX, backY + perpY);
      ctx.lineTo(backX - perpX, backY - perpY);
      ctx.closePath();
      ctx.fillStyle = isSelected ? '#ffe066' : '#f2be22';
      ctx.fill();
      ctx.strokeStyle = 'rgba(16, 20, 26, 0.92)';
      ctx.lineWidth = 2.2 * scale;
      ctx.stroke();
      ctx.restore();
    }

    // 1b. Draw active combat flanking arrows (crimson pincer arrows from EVERY attacking hex!)
    if (this.battles.length > 0) {
      for (const bat of this.battles) {
        const defProv = this.world.provinces[bat.defenderProvinceId];
        if (!defProv) continue;
        const [dx, dy] = this.worldToScreen(defProv.seedX, defProv.seedY);

        // Encircled pocket pulsing ring around defender hex
        if (bat.isEncircled) {
          const pulse = 1 + Math.sin(this.animTime * 6.5) * 0.14;
          ctx.save();
          ctx.beginPath();
          ctx.arc(dx, dy, 22 * scale * pulse, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
          ctx.lineWidth = 2.6 * scale;
          ctx.setLineDash([5 * scale, 4 * scale]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        for (const atkProvId of bat.attackerProvinceIds) {
          const atkProv = this.world.provinces[atkProvId];
          if (!atkProv) continue;
          const [ax, ay] = this.worldToScreen(atkProv.seedX, atkProv.seedY);
          const ang = Math.atan2(dy - ay, dx - ax);
          const len = Math.hypot(dx - ax, dy - ay);
          if (len < 6) continue;

          const startX = ax + Math.cos(ang) * Math.min(18 * scale, len * 0.18);
          const startY = ay + Math.sin(ang) * Math.min(18 * scale, len * 0.18);
          const endX = dx - Math.cos(ang) * Math.min(16 * scale, len * 0.22);
          const endY = dy - Math.sin(ang) * Math.min(16 * scale, len * 0.22);

          ctx.save();
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.strokeStyle = 'rgba(22, 12, 12, 0.9)';
          ctx.lineWidth = 7.5 * scale;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.strokeStyle = bat.flankDirections >= 2 ? '#ff5555' : '#e03e3e';
          ctx.lineWidth = 4.2 * scale;
          ctx.setLineDash([7 * scale, 5 * scale]);
          ctx.lineDashOffset = -this.animTime * 28 * scale;
          ctx.stroke();
          ctx.setLineDash([]);

          const headLen = 12 * scale;
          const headW = 7.5 * scale;
          ctx.beginPath();
          ctx.moveTo(endX, endY);
          ctx.lineTo(
            endX - Math.cos(ang) * headLen - Math.sin(ang) * headW,
            endY - Math.sin(ang) * headLen + Math.cos(ang) * headW
          );
          ctx.lineTo(
            endX - Math.cos(ang) * headLen + Math.sin(ang) * headW,
            endY - Math.sin(ang) * headLen - Math.cos(ang) * headW
          );
          ctx.closePath();
          ctx.fillStyle = '#ff6b6b';
          ctx.fill();
          ctx.strokeStyle = 'rgba(22, 12, 12, 0.9)';
          ctx.lineWidth = 1.6 * scale;
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 2. Group stationary units by country + province + type so infantry and tanks sit cleanly side-by-side
    interface StackEntry {
      rep: DivisionUnit;
      count: number;
      hasSelected: boolean;
      avgOrg: number;
      avgHp: number;
      marching: boolean;
      isForeign: boolean;
    }
    const stacks: StackEntry[] = [];
    const byKey = new Map<string, StackEntry>();
    const typesByProv = new Map<string, number>();

    for (let i = 0; i < this.divisions.length; i++) {
      const div = this.divisions[i];
      if (div.embarkedOnSquadronId) continue; // Carried at sea aboard Transport/Battleship
      const marching = div.path.length > 0;
      const isSel = div.id === this.selectedDivisionId;
      const isForeign = !!this.activePlayerCountryId && div.countryId !== this.activePlayerCountryId;

      if (!marching) {
        const provKey = `${div.countryId}:${div.provinceId}`;
        const bit = div.type === 'tank' ? 4 : div.type === 'antitank' ? 2 : 1;
        typesByProv.set(provKey, (typesByProv.get(provKey) ?? 0) | bit);
      }

      if (marching || isSel) {
        stacks.push({
          rep: div,
          count: 1,
          hasSelected: isSel,
          avgOrg: div.org,
          avgHp: div.hp,
          marching,
          isForeign,
        });
      } else {
        const key = `${div.countryId}:${div.provinceId}:${div.type}`;
        const existing = byKey.get(key);
        if (existing) {
          existing.count += 1;
          existing.avgOrg = (existing.avgOrg * (existing.count - 1) + div.org) / existing.count;
          existing.avgHp = (existing.avgHp * (existing.count - 1) + div.hp) / existing.count;
        } else {
          const entry: StackEntry = {
            rep: div,
            count: 1,
            hasSelected: false,
            avgOrg: div.org,
            avgHp: div.hp,
            marching: false,
            isForeign,
          };
          byKey.set(key, entry);
          stacks.push(entry);
        }
      }
    }

    // Sort back-to-front by screen Y so lower models overlap upper cleanly in 2.5D
    stacks.sort((a, b) => a.rep.y - b.rep.y);

    for (let i = 0; i < stacks.length; i++) {
      const st = stacks[i];
      const div = st.rep;
      const [baseX, baseY] = this.worldToScreen(div.x, div.y);
      const mask = !st.marching ? typesByProv.get(`${div.countryId}:${div.provinceId}`) ?? 0 : 0;
      const ox =
        mask === 0 || mask === 1 || mask === 2 || mask === 4
          ? 0
          : (div.type === 'tank' ? 16 : div.type === 'antitank' ? 0 : -16) * scale;
      const sx = baseX + ox;
      const sy = baseY;
      if (sx < -48 || sx > w + 48 || sy < -48 || sy > h + 48) continue;

      const phase = this.animTime * (div.type === 'tank' ? 12 : 7.8) + i * 1.3;
      const bob = st.marching
        ? Math.abs(Math.sin(phase)) * (div.type === 'tank' ? -1.1 : -2.6) * scale
        : 0;
      const stride = st.marching ? Math.sin(phase) * 2.5 * scale : 0;

      ctx.save();
      ctx.translate(sx, sy);

      // Pulsing golden selection ring on the ground
      if (st.hasSelected) {
        const pulse = 1 + Math.sin(this.animTime * 5.2) * 0.08;
        ctx.save();
        ctx.scale(1, 0.56);
        ctx.beginPath();
        ctx.arc(0, 2 * scale, (div.type === 'tank' ? 20 : 16) * scale * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 220, 82, 0.24)';
        ctx.fill();
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2.6 * scale;
        ctx.stroke();
        ctx.restore();
      }

      // Soft cast 2.5D shadow projected to bottom-right
      ctx.beginPath();
      if (div.type === 'tank') {
        ctx.ellipse(4 * scale, 3 * scale, 16.5 * scale, 6.2 * scale, 0.14, 0, Math.PI * 2);
      } else {
        ctx.ellipse(5 * scale, 3 * scale, 11.5 * scale, 5.2 * scale, 0.24, 0, Math.PI * 2);
      }
      ctx.fillStyle = 'rgba(8, 14, 18, 0.45)';
      ctx.fill();

      // Render sculpted 2.5D model flipped horizontally by facing
      ctx.save();
      ctx.translate(0, bob);
      ctx.scale(div.facing * scale, scale);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      drawLandUnitModel(
        ctx,
        div.type,
        div.modelLevel ?? 1,
        stride,
        st.marching ? this.animTime * 22 : 0,
        div.countryColor,
        st.isForeign,
        () => this.drawInfantryModel(ctx, stride, div.countryColor, st.isForeign),
        () => this.drawTankModel(ctx, st.marching ? this.animTime * 22 : 0, div.countryColor, st.isForeign)
      );
      ctx.restore();

      // Compact HOI4-style stack count badge above the unit
      const badgeY = (div.type === 'tank' ? -27 : div.type === 'antitank' ? -31 : -36) * scale + bob * 0.5;
      const chipW = st.isForeign ? 7 * scale : 0;
      const bw = (st.count >= 10 ? 28 : 22) * scale + chipW;
      const bh = 12.5 * scale;

      ctx.fillStyle = st.hasSelected ? '#364234' : 'rgba(20, 26, 32, 0.92)';
      ctx.strokeStyle = st.hasSelected
        ? '#ffe066'
        : st.isForeign
          ? div.countryColor
          : '#809b6c';
      ctx.lineWidth = (st.hasSelected ? 1.9 : 1.4) * scale;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, badgeY - bh * 0.5, bw, bh, 3 * scale);
      ctx.fill();
      ctx.stroke();

      // Country-color square indicator on foreign badges for instant friend/foreign identification
      if (st.isForeign) {
        ctx.fillStyle = div.countryColor;
        ctx.beginPath();
        ctx.roundRect(
          -bw * 0.5 + 2.2 * scale,
          badgeY - 3.6 * scale,
          5.6 * scale,
          6.8 * scale,
          1.2 * scale
        );
        ctx.fill();
      }

      // Compact HP bar above badge (green -> amber -> red) whenever damaged or fighting
      const showHp = st.avgHp < 99.5 || st.hasSelected;
      if (showHp) {
        const hpRatio = Math.max(0.03, Math.min(1, st.avgHp / 100));
        const hpY = badgeY - bh * 0.5 - 4.2 * scale;
        ctx.fillStyle = 'rgba(12, 16, 20, 0.9)';
        ctx.fillRect(-bw * 0.5, hpY, bw, 3.0 * scale);
        ctx.fillStyle =
          st.avgHp >= 60 ? '#4ade80' : st.avgHp >= 30 ? '#fbbf24' : '#ef4444';
        ctx.fillRect(-bw * 0.5 + 0.5 * scale, hpY + 0.5 * scale, (bw - 1 * scale) * hpRatio, 2.0 * scale);
      }

      // Tiny org bar along bottom edge of badge
      const barW = (bw - 4 * scale) * Math.max(0.1, Math.min(1, st.avgOrg / 100));
      ctx.fillStyle = st.marching ? '#facc15' : st.isForeign ? '#cbd5e1' : '#65d65c';
      ctx.fillRect(-bw * 0.5 + 2 * scale, badgeY + bh * 0.5 - 2.6 * scale, barW, 1.8 * scale);

      ctx.font = `800 ${(9.4 * scale).toFixed(1)}px "Manrope", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(String(st.count), chipW * 0.42, badgeY - 0.8 * scale);

      if (div.noSupply || div.cutOffFromPort) {
        const rx = bw * 0.5 + 3.5 * scale;
        const ry = badgeY - bh * 0.5;
        ctx.beginPath();
        ctx.arc(rx, ry, 4.4 * scale, 0, Math.PI * 2);
        ctx.fillStyle = div.cutOffFromPort ? '#d97706' : '#dc2626';
        ctx.fill();
        ctx.strokeStyle = '#14191e';
        ctx.lineWidth = Math.max(0.8, 1.1 * scale);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${(6.6 * scale).toFixed(1)}px "Manrope", system-ui, sans-serif`;
        ctx.fillText(div.cutOffFromPort ? '⚓' : '!', rx, ry + 0.3 * scale);
      }

      ctx.restore();
    }

    // 3. Draw floating crossed-swords combat bubbles with live win % & flanking multiplier badge
    if (this.battles.length > 0) {
      for (const bat of this.battles) {
        const defProv = this.world.provinces[bat.defenderProvinceId];
        if (!defProv) continue;
        let sumX = defProv.seedX;
        let sumY = defProv.seedY;
        let cnt = 1;
        for (const apId of bat.attackerProvinceIds) {
          const ap = this.world.provinces[apId];
          if (!ap) continue;
          sumX += ap.seedX;
          sumY += ap.seedY;
          cnt += 1;
        }
        const [bx, by] = this.worldToScreen(sumX / cnt, sumY / cnt);
        if (bx < -40 || bx > w + 40 || by < -40 || by > h + 40) continue;

        const pct = bat.winProbabilityPct;
        const bgColor =
          pct >= 58 ? '#235e34' : pct >= 42 ? '#785a1a' : '#732424';
        const rimColor = bat.isEncircled
          ? '#ff4d4d'
          : bat.flankDirections >= 2
            ? '#ffe066'
            : '#f8fafc';

        const pillW = (bat.flankDirections >= 2 ? 48 : 38) * scale;
        const pillH = 20 * scale;

        ctx.save();
        ctx.translate(bx, by - 6 * scale);
        ctx.fillStyle = bgColor;
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = (bat.flankDirections >= 2 ? 2.2 : 1.6) * scale;
        ctx.beginPath();
        ctx.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, 9 * scale);
        ctx.fill();
        ctx.stroke();

        // Crossed swords symbol + win %
        ctx.font = `800 ${(9.5 * scale).toFixed(1)}px "Manrope", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        const label =
          bat.flankDirections >= 2
            ? `⚔ ${pct}% ×${bat.flankDirections}`
            : `⚔ ${pct}%`;
        ctx.fillText(label, 0, 0.5 * scale);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawInfantryModel(
    ctx: CanvasRenderingContext2D,
    stride: number,
    countryColor: string,
    isForeign: boolean
  ) {
    // Left leg & boot (back)
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, -6);
    ctx.lineTo(-4.0 - stride * 0.6, 0.5);
    ctx.stroke();
    ctx.strokeStyle = isForeign ? '#444b52' : '#47543a';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Right leg & boot (front)
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(2.5, -6);
    ctx.lineTo(3.8 + stride * 0.6, 1.0);
    ctx.stroke();
    ctx.strokeStyle = isForeign ? '#565e66' : '#5a6b48';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Boots
    ctx.fillStyle = '#201e1b';
    ctx.fillRect(-6.0 - stride * 0.6, -0.5, 4.6, 2.8);
    ctx.fillRect(1.8 + stride * 0.6, 0, 4.8, 2.8);

    // Backpack behind shoulder
    ctx.fillStyle = isForeign ? '#474e52' : '#4d583c';
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8.8, -16.8, 5.2, 8.2, 1.6);
    ctx.fill();
    ctx.stroke();

    // Sculpted torso / military coat with top-left highlight & shaded right edge
    const torsoGrad = ctx.createLinearGradient(-5, -18, 6, -5);
    if (isForeign) {
      torsoGrad.addColorStop(0, '#7c858c');
      torsoGrad.addColorStop(0.55, '#59636b');
      torsoGrad.addColorStop(1, '#363d44');
    } else {
      torsoGrad.addColorStop(0, '#8ba06b');
      torsoGrad.addColorStop(0.55, '#64784d');
      torsoGrad.addColorStop(1, '#3d4c2f');
    }
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5.2, -16.8);
    ctx.quadraticCurveTo(0, -19.2, 5.4, -16.5);
    ctx.lineTo(6.2, -5.8);
    ctx.lineTo(-5.8, -5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Country-color armband on foreign soldier shoulders for crisp faction identification
    if (isForeign) {
      ctx.fillStyle = countryColor;
      ctx.fillRect(-4.6, -15.4, 3.6, 2.3);
    }

    // Brown leather webbing belt & buckle
    ctx.fillStyle = '#4c3824';
    ctx.fillRect(-5.4, -9.2, 11.0, 2.1);
    ctx.fillStyle = '#d4b362';
    ctx.fillRect(0.2, -9.3, 2.0, 2.3);

    // Neck & shaded face profile
    ctx.fillStyle = '#d4ae8a';
    ctx.strokeStyle = '#181410';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0.8, -20.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Diagonal rifle (wooden stock + dark steel barrel) held forward
    ctx.strokeStyle = '#101414';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-4.0, -9.5);
    ctx.lineTo(14.5, -17.8);
    ctx.stroke();
    ctx.strokeStyle = '#75502f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3.6, -9.7);
    ctx.lineTo(4.2, -13.2);
    ctx.stroke();
    ctx.strokeStyle = '#5c6670';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4.2, -13.2);
    ctx.lineTo(14.5, -17.8);
    ctx.stroke();

    // Front forearm gripping rifle
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, -14.8);
    ctx.lineTo(3.8, -12.6);
    ctx.stroke();
    ctx.strokeStyle = isForeign ? '#69737a' : '#758c5a';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Iconic rounded steel helmet with specular highlight
    const helmGrad = ctx.createRadialGradient(-1.5, -24.8, 0.8, 0.6, -22.8, 7.6);
    if (isForeign) {
      helmGrad.addColorStop(0, '#96a0a8');
      helmGrad.addColorStop(0.55, '#5b656e');
      helmGrad.addColorStop(1, '#30373d');
    } else {
      helmGrad.addColorStop(0, '#a6bf82');
      helmGrad.addColorStop(0.55, '#687f50');
      helmGrad.addColorStop(1, '#364429');
    }
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0.4, -21.8, 6.2, Math.PI * 1.03, Math.PI * 1.98);
    ctx.lineTo(7.4, -20.9);
    ctx.quadraticCurveTo(0.4, -19.2, -6.5, -21.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp helmet specular glint
    ctx.fillStyle = 'rgba(235, 250, 205, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-1.6, -24.6, 2.0, 1.0, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawTankModel(
    ctx: CanvasRenderingContext2D,
    treadPhase: number,
    countryColor: string,
    isForeign: boolean
  ) {
    // 1. Far-side dark caterpillar tread (gives 2.5D depth behind hull)
    ctx.fillStyle = '#1f2326';
    ctx.strokeStyle = '#101414';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-13.8, -6.2, 26.8, 6.2, 3.0);
    ctx.fill();
    ctx.stroke();

    // 2. Sculpted sloped armored hull with sunlit top plate & shaded side skirt
    const hullGrad = ctx.createLinearGradient(-13, -13, 12, -2);
    if (isForeign) {
      hullGrad.addColorStop(0, '#879199');
      hullGrad.addColorStop(0.55, '#59636c');
      hullGrad.addColorStop(1, '#31383f');
    } else {
      hullGrad.addColorStop(0, '#96ad74');
      hullGrad.addColorStop(0.55, '#64794b');
      hullGrad.addColorStop(1, '#3a492b');
    }
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14.5, -4.5);
    ctx.lineTo(-11.2, -10.8);
    ctx.lineTo(10.2, -10.8);
    ctx.lineTo(15.2, -5.2);
    ctx.lineTo(12.2, -1.6);
    ctx.lineTo(-13.5, -1.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sunlit top glacis plate bevel
    ctx.fillStyle = isForeign ? 'rgba(210, 224, 236, 0.25)' : 'rgba(220, 240, 185, 0.26)';
    ctx.beginPath();
    ctx.moveTo(-10.5, -10.2);
    ctx.lineTo(9.8, -10.2);
    ctx.lineTo(13.8, -6.2);
    ctx.lineTo(-12.2, -6.2);
    ctx.closePath();
    ctx.fill();

    // 3. Foreground armored track & road wheels
    ctx.fillStyle = '#252a2e';
    ctx.strokeStyle = '#101414';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-13.2, -3.5, 26.2, 6.2, 3.0);
    ctx.fill();
    ctx.stroke();

    // Road wheels along track
    const wheelXs = [-9.2, -4.6, 0, 4.6, 9.2];
    for (let i = 0; i < wheelXs.length; i++) {
      const wx = wheelXs[i];
      ctx.fillStyle = isForeign ? '#5b656e' : '#586944';
      ctx.beginPath();
      ctx.arc(wx, -0.4, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#202428';
      ctx.beginPath();
      ctx.arc(wx, -0.4, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle animated tread ticks while tank moves
    if (treadPhase !== 0) {
      ctx.fillStyle = 'rgba(200, 210, 215, 0.35)';
      const shift = treadPhase % 4;
      for (let tx = -11 + shift; tx < 11; tx += 4) {
        ctx.fillRect(tx, -3.2, 1.5, 1.0);
      }
    }

    // 4. Long steel cannon barrel with muzzle brake protruding forward
    ctx.strokeStyle = '#101414';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(4.0, -13.2);
    ctx.lineTo(20.0, -14.8);
    ctx.stroke();
    ctx.strokeStyle = isForeign ? '#7d8891' : '#7b8f64';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(4.0, -13.4);
    ctx.lineTo(19.6, -15.0);
    ctx.stroke();
    // Muzzle brake cap
    ctx.fillStyle = '#1a2024';
    ctx.fillRect(18.5, -16.4, 2.8, 3.0);

    // 5. Sculpted beveled turret seated atop hull
    const turretGrad = ctx.createRadialGradient(-2.8, -16.8, 1.2, 0, -13.8, 11);
    if (isForeign) {
      turretGrad.addColorStop(0, '#a3adb5');
      turretGrad.addColorStop(0.55, '#646f78');
      turretGrad.addColorStop(1, '#31383f');
    } else {
      turretGrad.addColorStop(0, '#b0c988');
      turretGrad.addColorStop(0.55, '#6b8252');
      turretGrad.addColorStop(1, '#364429');
    }
    ctx.fillStyle = turretGrad;
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-8.8, -10.4);
    ctx.lineTo(-6.2, -16.8);
    ctx.lineTo(4.2, -17.0);
    ctx.lineTo(7.4, -12.6);
    ctx.lineTo(6.4, -10.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Identification color stripe on turret side for foreign tanks
    if (isForeign) {
      ctx.fillStyle = countryColor;
      ctx.fillRect(-4.8, -13.6, 5.8, 2.2);
    }

    // Commander cupola & hatch ring on turret roof
    ctx.fillStyle = isForeign ? '#4a545c' : '#4a5d38';
    ctx.strokeStyle = '#141a12';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-1.4, -17.2, 3.2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp turret specular glint
    ctx.fillStyle = 'rgba(235, 250, 205, 0.58)';
    ctx.beginPath();
    ctx.ellipse(-3.6, -15.4, 2.4, 0.9, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderLabels(ctx: CanvasRenderingContext2D, visibleCountries: CountryData[]) {
    const z = this.zoom;
    const w = this.width;
    const h = this.height;
    const placed: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    const activeCountryId =
      this.selectedCountry?.id ?? this.hoveredCountry?.id ?? this.activePlayerCountryId ?? null;

    // Country names prioritized by area
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const minArea = z < 0.55 ? 16000 : z < 0.9 ? 6500 : z < 1.5 ? 1800 : z < 2.6 ? 500 : 120;

    for (let i = 0; i < visibleCountries.length; i++) {
      const c = visibleCountries[i];
      const isHighlighted = c.id === activeCountryId;
      if (!isHighlighted && c.totalArea < minArea) continue;

      const sx = (c.labelX - this.camX) * z + w * 0.5;
      const sy = (c.labelY - this.camY) * z + h * 0.5;
      if (sx < 60 || sx > w - 60 || sy < 70 || sy > h - 105) continue;

      const name = c.meta[this.language].toUpperCase();
      const fontSize =
        c.totalArea > 80000
          ? Math.min(18, Math.max(12, 11 + z * 2.5))
          : c.totalArea > 12000
            ? Math.min(15, Math.max(10.5, 9.5 + z * 1.8))
            : Math.min(13, Math.max(9.5, 8.5 + z * 1.4));

      ctx.font = `700 ${fontSize.toFixed(1)}px "Manrope", system-ui, sans-serif`;
      const metrics = ctx.measureText(name);
      const bw = metrics.width + 14;
      const bh = fontSize + 8;
      const rect = { x1: sx - bw * 0.5, y1: sy - bh * 0.5, x2: sx + bw * 0.5, y2: sy + bh * 0.5 };

      if (!isHighlighted) {
        let overlaps = false;
        for (let p = 0; p < placed.length; p++) {
          const o = placed[p];
          if (rect.x1 < o.x2 && rect.x2 > o.x1 && rect.y1 < o.y2 && rect.y2 > o.y1) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;
      }

      placed.push(rect);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = z >= 3.2 ? 'rgba(10, 15, 22, 0.55)' : 'rgba(10, 15, 22, 0.88)';
      ctx.lineWidth = 3.5;
      ctx.strokeText(name, sx, sy);
      ctx.fillStyle = isHighlighted
        ? '#ffe596'
        : z >= 3.2
          ? 'rgba(248, 245, 236, 0.7)'
          : 'rgba(248, 245, 236, 0.96)';
      ctx.fillText(name, sx, sy);
    }

    // Capital & Provincial City Labels (fade in sync with stars & white dots!)
    const starAlpha = smoothstep(1.15, 1.65, z);
    const cityDotAlpha = smoothstep(2.2, 2.85, z);

    if (starAlpha > 0.05 || cityDotAlpha > 0.05) {
      const sortedCities = [...this.cities].sort((a, b) => {
        if (a.isCapital && !b.isCapital) return -1;
        if (!a.isCapital && b.isCapital) return 1;
        return a.tier - b.tier;
      });

      for (let i = 0; i < sortedCities.length; i++) {
        const city = sortedCities[i];
        const alpha = city.isCapital ? starAlpha : cityDotAlpha;
        if (alpha <= 0.05) continue;

        const sx = (city.x - this.camX) * z + w * 0.5;
        const sy = (city.y - this.camY) * z + h * 0.5 - (city.isCapital ? 13 : 10);
        if (sx < 44 || sx > w - 44 || sy < 66 || sy > h - 102) continue;

        const label = city[this.language];
        const fontSize = city.isCapital ? 11.5 : 10;
        ctx.font = `${city.isCapital ? 700 : 600} ${fontSize}px "Manrope", system-ui, sans-serif`;
        const mw = ctx.measureText(label).width + 10;
        const rect = {
          x1: sx - mw * 0.5,
          y1: sy - 7,
          x2: sx + mw * 0.5,
          y2: sy + 7,
        };

        let overlaps = false;
        for (let q = 0; q < placed.length; q++) {
          const o = placed[q];
          if (rect.x1 < o.x2 && rect.x2 > o.x1 && rect.y1 < o.y2 && rect.y2 > o.y1) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;
        placed.push(rect);

        const isSelected = city.provinceId !== null && city.provinceId === this.selectedProvince?.id;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(10, 14, 20, 0.92)';
        ctx.lineWidth = 3.0;
        ctx.strokeText(label, sx, sy);
        ctx.fillStyle = isSelected ? '#ffe596' : city.isCapital ? '#fff4cc' : '#f1f5f9';
        ctx.fillText(label, sx, sy);
        ctx.restore();
      }
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.remove();
  }
}
