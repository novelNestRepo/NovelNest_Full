import { geoArea, geoBounds, geoCentroid, geoCircle, geoContains, geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

type Point = [number, number];
type Shape = Feature<Polygon | MultiPolygon, { name: string }>;

interface Land {
  name: string;
  shape: Shape;
  bounds: [Point, Point];
  /** The biggest single piece: where the camera goes for a land with far-off islands. */
  centre: Point;
  /** Angle from the centre to the edge of that piece, in radians. */
  reach: number;
  /** The same for all its pieces, however far off. */
  span: number;
  tint: number;
}

interface View { lon: number; lat: number; zoom: number; x: number; y: number }
interface Flight { from: View; to: View; start: number; length: number; turn: number; done: () => void }

export interface GlobeEvents {
  onPick: (name: string) => void;
  onSea: () => void;
  onHover: (name: string | null, x: number, y: number) => void;
}

const PARCHMENT = ["#d8bc86", "#cfae74", "#e0c996", "#c9a56b", "#d4b57f"];
const GRATICULE = geoGraticule10();
const MAX_ZOOM = 16;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

const pieces = ({ geometry }: Shape): Polygon[] =>
  geometry.type === "Polygon" ? [geometry] : geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }));

function toLands(topology: Topology): Land[] {
  const { features } = feature(topology, topology.objects.countries as GeometryCollection<{ name: string }>);
  return (features as Shape[]).map((shape, i) => {
    const main = pieces(shape).reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
    const centre = geoCentroid(main);
    const farthest = (piece: Polygon) => Math.max(...piece.coordinates[0].map((point) => geoDistance(centre, point as Point)));
    const span = Math.max(...pieces(shape).map(farthest));
    return { name: shape.properties.name, shape, bounds: geoBounds(shape), centre, reach: farthest(main), span, tint: (i * 7) % PARCHMENT.length };
  });
}

const near = ([[west, south], [east, north]]: [Point, Point], [lon, lat]: Point) =>
  lat >= south && lat <= north && (west <= east ? lon >= west && lon <= east : lon >= west || lon <= east);

/** An antique globe on a canvas: spin it, zoom it, or send it flying to a land. */
export class Globe {
  private ctx: CanvasRenderingContext2D;
  private rough: Land[] = [];
  private fine: Land[] = [];
  private view: View = { lon: 25, lat: 22, zoom: 1, x: 0, y: 0 };
  private flight: Flight | null = null;
  private spin = { lon: 0, lat: 0 };
  private chosen: Land | null = null;
  private chosenAt = 0;
  private rippleAt = -Infinity;
  private hovered: string | null = null;
  private visited = new Set<string>();
  private pointers = new Map<number, Point>();
  private travelled = 0;
  private pinch = 0;
  private lastTouch = 0;
  private frame = 0;
  private dirty = true;
  /** The sea and the other lands, kept while only the chosen land is animated. */
  private still = document.createElement("canvas");
  private width = 0;
  private height = 0;
  private margins = { right: 0, bottom: 0 };
  private calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private cleanup: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement, private events: GlobeEvents) {
    this.ctx = canvas.getContext("2d")!;
    const on = <K extends keyof HTMLElementEventMap>(type: K, handler: (e: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
      canvas.addEventListener(type, handler, options);
      this.cleanup.push(() => canvas.removeEventListener(type, handler));
    };
    on("pointerdown", this.press);
    on("pointermove", this.move);
    on("pointerup", this.release);
    on("pointercancel", this.release);
    on("pointerleave", () => this.hover(null));
    on("wheel", this.wheel, { passive: false });
    const resize = new ResizeObserver(() => this.resize());
    resize.observe(canvas);
    this.cleanup.push(() => resize.disconnect());
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** A light map first, so the globe appears at once, then the detailed one. */
  async load() {
    const get = async (detail: string) => {
      const res = await fetch(`/atlas/land-${detail}.json`);
      if (!res.ok) throw new Error(`Map answered ${res.status}`);
      return toLands(await res.json());
    };
    this.rough = await get("110m");
    this.dirty = true;
    this.fine = await get("50m");
    this.dirty = true;
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.cleanup.forEach((undo) => undo());
  }

  setVisited(names: Iterable<string>) {
    this.visited = new Set(names);
    this.dirty = true;
  }

  /** Space covered by the story, so the land stays in the part you can see. */
  setMargins(right: number, bottom: number) {
    this.margins = { right, bottom };
    if (this.chosen && !this.flight) this.flyTo(this.chosen.name);
  }

  flyTo(name: string): Promise<boolean> {
    const land = this.lands().find((l) => l.name === name);
    if (!land) return Promise.resolve(false);
    const { right, bottom } = this.margins;
    const room = Math.min(this.width - right, this.height - bottom) * 0.36;
    const zoom = clamp(room / (this.radius() * Math.sin(Math.min(land.reach, Math.PI / 2))), 1.15, MAX_ZOOM);
    if (this.chosen !== land) this.chosenAt = Infinity;
    this.chosen = land;
    return this.fly({ lon: land.centre[0], lat: land.centre[1], zoom, x: -right / 2, y: -bottom / 2 }).then((arrived) => {
      if (arrived && this.chosenAt === Infinity) this.chosenAt = performance.now();
      return arrived;
    });
  }

  leave() {
    this.chosen = null;
    this.fly({ lon: this.view.lon, lat: clamp(this.view.lat, -30, 30), ...this.home() });
  }

  /** A ring of gold spreading over the land, once for every new chapter. */
  ripple() {
    if (!this.calm) this.rippleAt = performance.now();
    this.dirty = true;
  }

  private lands = () => (this.fine.length ? this.fine : this.rough);
  private radius = () => Math.min(this.width * 0.45, this.height * 0.39);
  /** On its own the globe sits a little high, above its title. */
  private home = () => ({ zoom: 1, x: 0, y: -this.height * 0.035 });

  private fly(to: View): Promise<boolean> {
    this.flight?.done();
    this.spin = { lon: 0, lat: 0 };
    const from = { ...this.view };
    const turn = geoDistance([from.lon, from.lat], [to.lon, to.lat]);
    return new Promise((resolve) => {
      const flight: Flight = { from, to, turn, start: performance.now(), length: this.calm ? 0 : 1300 + 700 * turn, done: () => {} };
      flight.done = () => {
        if (this.flight === flight) this.flight = null;
        const { lon, lat, zoom } = this.view;
        resolve(lon === to.lon && lat === to.lat && zoom === to.zoom);
      };
      this.flight = flight;
      this.dirty = true;
    });
  }

  private resize() {
    const { clientWidth, clientHeight } = this.canvas;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    this.width = clientWidth;
    this.height = clientHeight;
    this.canvas.width = clientWidth * ratio;
    this.canvas.height = clientHeight * ratio;
    if (!this.chosen && !this.flight) this.view.y = this.home().y;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.dirty = true;
  }

  private projection() {
    const { lon, lat, zoom, x, y } = this.view;
    return geoOrthographic()
      .scale(this.radius() * zoom)
      .translate([this.width / 2 + x, this.height / 2 + y])
      .rotate([-lon, -lat])
      .clipAngle(90)
      .clipExtent([[-20, -20], [this.width + 20, this.height + 20]])
      .precision(0); // The map's points are close enough together to join with straight lines
  }

  private spot(e: PointerEvent | WheelEvent): Point {
    const box = this.canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  }

  private find([px, py]: Point): string | null {
    const projection = this.projection();
    const [cx, cy] = projection.translate();
    if (Math.hypot(px - cx, py - cy) > projection.scale()) return null;
    const place = projection.invert!([px, py]);
    if (!place) return null;
    const hit = this.lands().find((land) => near(land.bounds, place) && geoContains(land.shape, place));
    if (hit) return hit.name;
    // Small islands are hard to hit, so a near miss counts.
    let best: string | null = null;
    let distance = 16;
    for (const land of this.lands()) {
      if (land.reach * projection.scale() > 12 || geoDistance(place, land.centre) > 0.5) continue;
      const at = projection(land.centre)!;
      const away = Math.hypot(at[0] - px, at[1] - py);
      if (away < distance) [best, distance] = [land.name, away];
    }
    return best;
  }

  private hover(name: string | null, x = 0, y = 0) {
    if (name !== this.hovered) this.dirty = true;
    this.hovered = name;
    this.canvas.style.cursor = this.pointers.size ? "grabbing" : name ? "pointer" : "grab";
    this.events.onHover(name, x, y);
  }

  private press = (e: PointerEvent) => {
    this.canvas.setPointerCapture(e.pointerId);
    if (!this.pointers.size) this.travelled = 0;
    this.pointers.set(e.pointerId, this.spot(e));
    this.pinch = 0;
    this.spin = { lon: 0, lat: 0 };
  };

  private move = (e: PointerEvent) => {
    const now = this.spot(e);
    const before = this.pointers.get(e.pointerId);
    if (!before) {
      if (e.pointerType === "mouse" && !this.flight) this.hover(this.find(now), ...now);
      return;
    }
    this.pointers.set(e.pointerId, now);
    this.lastTouch = performance.now();
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const spread = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (this.pinch) this.zoomBy(spread / this.pinch);
      this.pinch = spread;
      this.travelled = 99;
      return;
    }
    const [dx, dy] = [now[0] - before[0], now[1] - before[1]];
    this.travelled += Math.hypot(dx, dy);
    if (this.travelled < 6) return;
    this.flight?.done();
    this.hover(null);
    const perPixel = 180 / Math.PI / (this.radius() * this.view.zoom);
    this.spin = { lon: -dx * perPixel, lat: dy * perPixel };
    this.turnBy(this.spin.lon, this.spin.lat);
  };

  private release = (e: PointerEvent) => {
    if (!this.pointers.delete(e.pointerId)) return;
    if (this.calm || performance.now() - this.lastTouch > 80) this.spin = { lon: 0, lat: 0 };
    this.lastTouch = performance.now();
    if (e.type === "pointercancel" || this.pointers.size || this.travelled >= 6) return;
    const name = this.find(this.spot(e));
    this.hover(null);
    if (name) this.events.onPick(name);
    else this.events.onSea();
  };

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    this.lastTouch = performance.now();
    this.zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
  };

  zoomBy(factor: number) {
    this.flight?.done();
    this.view.zoom = clamp(this.view.zoom * factor, 0.8, MAX_ZOOM);
    this.dirty = true;
  }

  private turnBy(lon: number, lat: number) {
    this.view.lon = ((this.view.lon + lon + 540) % 360) - 180;
    this.view.lat = clamp(this.view.lat + lat, -85, 85);
    this.dirty = true;
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    if (this.flight) {
      const { from, to, start, length, turn, done } = this.flight;
      const t = length ? clamp((now - start) / length, 0, 1) : 1;
      const p = ease(t);
      const [lon, lat] = turn > 1e-6 ? geoInterpolate([from.lon, from.lat], [to.lon, to.lat])(p) : [to.lon, to.lat];
      // Long flights rise a little before they come down.
      const rise = 1 - Math.sin(Math.PI * p) * Math.min(0.45, turn * 0.22);
      this.view = t === 1 ? { ...to } : {
        lon,
        lat,
        zoom: from.zoom * (to.zoom / from.zoom) ** p * rise,
        x: from.x + (to.x - from.x) * p,
        y: from.y + (to.y - from.y) * p,
      };
      this.dirty = true;
      if (t === 1) done();
    } else if (!this.pointers.size) {
      if (Math.hypot(this.spin.lon, this.spin.lat) > 0.004) {
        this.turnBy(this.spin.lon, this.spin.lat);
        this.spin.lon *= 0.94;
        this.spin.lat *= 0.94;
      } else if (!this.chosen && !this.calm && !this.hovered && this.view.zoom < 1.6 && now - this.lastTouch > 2500) {
        this.turnBy(0.055, 0);
      }
    }
    const moved = this.dirty;
    this.dirty = false;
    if (moved || (this.chosen && !this.calm && (now - this.chosenAt < 2600 || now - this.rippleAt < 2600))) this.draw(now, moved);
  };

  private draw(now: number, moved: boolean) {
    const { ctx, canvas, still, width, height } = this;
    const projection = this.projection();
    const path = geoPath(projection, ctx);
    ctx.clearRect(0, 0, width, height);
    if (moved) {
      this.drawWorld(path, projection);
      if (this.chosen && !this.flight) {
        still.width = canvas.width;
        still.height = canvas.height;
        still.getContext("2d")!.drawImage(canvas, 0, 0);
      }
    } else {
      ctx.drawImage(still, 0, 0, width, height);
    }
    if (this.chosen) this.drawChosen(path, projection, now);
    this.drawShade(projection);
  }

  private drawWorld(path: ReturnType<typeof geoPath>, projection: ReturnType<typeof geoOrthographic>) {
    const { ctx, width, height } = this;
    const [cx, cy] = projection.translate();
    const r = projection.scale();

    // Lamplight around the globe, then the brass rim
    const glow = ctx.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.32);
    glow.addColorStop(0, "rgb(240 184 104 / 0.34)");
    glow.addColorStop(1, "rgb(240 184 104 / 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    const sea = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
    sea.addColorStop(0, "#4f7f80");
    sea.addColorStop(0.7, "#2c585d");
    sea.addColorStop(1, "#17363d");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fillStyle = sea;
    ctx.fill();

    ctx.beginPath();
    path(GRATICULE);
    ctx.strokeStyle = "rgb(232 194 122 / 0.16)";
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Moving at a distance, nobody sees the fine coast; up close it matters.
    const moving = this.flight || this.pointers.size || (!this.chosen && !this.hovered);
    const facing = [this.view.lon, this.view.lat] as Point;
    const corner = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
    const horizon = Math.asin(Math.min(1, corner / r));
    const lands = this.fine.length && !moving ? this.fine : this.rough;
    const dim = this.chosen ? 0.5 : 1;
    ctx.lineJoin = "round";
    for (const land of lands) {
      if (land.name === this.chosen?.name || geoDistance(facing, land.centre) - land.span > horizon) continue;
      ctx.beginPath();
      path(land.shape);
      ctx.globalAlpha = dim;
      ctx.fillStyle = land.name === this.hovered ? "#f6dfa9" : this.visited.has(land.name) ? "#c2784e" : PARCHMENT[land.tint];
      ctx.fill();
      ctx.strokeStyle = "rgb(84 48 29 / 0.75)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Lands too small to see get a brass pin
    for (const land of this.lands()) {
      if (land.reach * r > 4 || land.name === this.chosen?.name || geoDistance(facing, land.centre) > Math.min(1.45, horizon)) continue;
      const [x, y] = projection(land.centre)!;
      ctx.beginPath();
      ctx.arc(x, y, land.name === this.hovered ? 4 : 2, 0, 2 * Math.PI);
      ctx.fillStyle = this.visited.has(land.name) ? "#c2784e" : "#e8c27a";
      ctx.fill();
    }

  }

  private drawShade(projection: ReturnType<typeof geoOrthographic>) {
    const { ctx } = this;
    const [cx, cy] = projection.translate();
    const r = projection.scale();
    // The side away from the lamp
    const shade = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx, cy, r * 1.01);
    shade.addColorStop(0, "rgb(255 236 200 / 0.2)");
    shade.addColorStop(0.45, "rgb(255 236 200 / 0)");
    shade.addColorStop(0.46, "rgb(16 6 14 / 0)");
    shade.addColorStop(1, "rgb(16 6 14 / 0.62)");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = "#e8c27a";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 9, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgb(232 194 122 / 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawChosen(path: ReturnType<typeof geoPath>, projection: ReturnType<typeof geoOrthographic>, now: number) {
    const { ctx } = this;
    const { shape, centre, reach } = this.chosen!;
    const lit = this.calm ? 1 : clamp((now - this.chosenAt) / 1800, 0, 1);

    ctx.save();
    ctx.beginPath();
    path(shape);
    ctx.shadowColor = `rgb(255 204 120 / ${0.35 + 0.5 * lit})`;
    ctx.shadowBlur = 14 + 26 * lit;
    ctx.fillStyle = "#ecd3a0";
    ctx.fill();
    ctx.restore();

    // The border is drawn in, as if by pen
    ctx.save();
    ctx.beginPath();
    path(shape);
    const around = 14 * reach * projection.scale();
    ctx.setLineDash([around * lit, lit === 1 ? 0 : around]);
    ctx.strokeStyle = "#7f2c2f";
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    const age = (now - this.rippleAt) / 2400;
    if (age < 1) {
      for (const lag of [0, 0.18]) {
        const p = age - lag;
        if (p <= 0) continue;
        ctx.beginPath();
        path(geoCircle().center(centre).radius(Math.min(85, ((0.3 + 1.6 * p) * reach * 180) / Math.PI))());
        ctx.strokeStyle = `rgb(255 214 140 / ${0.75 * (1 - age)})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
}
